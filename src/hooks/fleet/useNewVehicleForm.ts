// src/hooks/fleet/useNewVehicleForm.ts
import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { VehicleCreate } from "@/lib/types";
import { useAuth } from "@/context/auth-context";
import { useSessionDraft } from "@/hooks/useSessionDraft";
import { parseSeats } from "@/lib/fleet/body-types";
import { EMPTY_INSURANCE, type InsuranceDraft, insurancePayload, insuranceProblems } from "@/lib/fleet/insurance";
import { isWholeAmount, NO_CENTS } from "@/lib/whole-money";

export const currentYear = new Date().getFullYear();
export const YEARS = Array.from({ length: currentYear - 2013 + 1 }, (_, i) => currentYear - i);

const EMPTY_VEHICLE_FORM = {
  make: "",
  model: "",
  year: "",
  plate_number: "",
  vin: "",
  body_type: "",
  seats: "",
  daily_rate: "",
  deposit_amount: "",
  current_mileage: "",
  next_service_km: "",
  insurance_number: "",
  insurance_expiry: "",
  notes: "",
  features: "",
};

export type NewVehicleField =
  "make" | "model" | "year" | "plate_number" | "body_type" | "seats" | "daily_rate" | "deposit_amount";

/** The steps of the phone flow, in order. Desktop shows the same sections on one page. */
export const NEW_VEHICLE_STEPS = [
  { id: "car", label: "Car", fields: ["make", "model", "year", "plate_number", "body_type", "seats"] },
  { id: "price", label: "Price", fields: ["daily_rate", "deposit_amount"] },
  { id: "insurance", label: "Insurance", fields: [] },
  { id: "documents", label: "Documents", fields: [] },
] as const satisfies readonly { id: string; label: string; fields: readonly NewVehicleField[] }[];

export type NewVehicleStepId = (typeof NEW_VEHICLE_STEPS)[number]["id"];

/** What is still missing from the required fields, in the words shown under each field. */
function requiredProblems(formData: typeof EMPTY_VEHICLE_FORM): Partial<Record<NewVehicleField, string>> {
  const problems: Partial<Record<NewVehicleField, string>> = {};
  if (!formData.make) problems.make = "Choose the make.";
  if (!formData.model) problems.model = "Choose the model.";
  if (!formData.year) problems.year = "Choose the year.";
  if (!formData.plate_number.trim()) problems.plate_number = "Enter the number plate.";
  if (!formData.body_type) problems.body_type = "Choose the body type.";
  if (parseSeats(formData.seats) === null) problems.seats = "Enter the seats (1 to 60).";
  if (!(parseFloat(formData.daily_rate) > 0)) problems.daily_rate = "Enter the daily rate.";
  else if (!isWholeAmount(formData.daily_rate)) problems.daily_rate = NO_CENTS;
  if (formData.deposit_amount.trim() && !isWholeAmount(formData.deposit_amount)) problems.deposit_amount = NO_CENTS;
  return problems;
}

interface Options {
  /** Runs after the car and its documents are saved. Defaults to going back to the fleet list. */
  onDone?: () => void;
}

export function useNewVehicleForm({ onDone }: Options = {}) {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const [insuranceFile, setInsuranceFile] = useState<File | null>(null);
  const [serviceFile, setServiceFile] = useState<File | null>(null);
  const [inspectionFile, setInspectionFile] = useState<File | null>(null);

  const [formData, setFormData] = useState({ ...EMPTY_VEHICLE_FORM });
  // The car's insurer, cover and excess (the contract's Insurance Excess clause).
  const [insurance, setInsurance] = useState<InsuranceDraft>({ ...EMPTY_INSURANCE });
  const [triedSave, setTriedSave] = useState(false);
  const [pendingVehicleId, setPendingVehicleId] = useState<number | null>(null);
  const [uploadedSlots, setUploadedSlots] = useState<string[]>([]);
  const vehicleDraftKey = user?.id && user.tenant_id ? `rg:draft:vehicle:${user.tenant_id}:${user.id}` : null;
  const vehicleDraftData = { formData, insurance, pendingVehicleId, uploadedSlots };
  const vehicleDraft = useSessionDraft(vehicleDraftKey, vehicleDraftData, (saved) => {
    setFormData({ ...EMPTY_VEHICLE_FORM, ...saved.formData });
    setInsurance({ ...EMPTY_INSURANCE, ...(saved.insurance ?? {}) });
    setPendingVehicleId(saved.pendingVehicleId);
    setUploadedSlots(saved.uploadedSlots || []);
  });

  const replaceDocument = (slot: string, setter: (file: File | null) => void) => (file: File | null) => {
    setter(file);
    setUploadedSlots((current) => current.filter((completed) => completed !== slot));
  };
  const clearDraft = () => {
    if (pendingVehicleId) return;
    vehicleDraft.clear();
    setFormData({ ...EMPTY_VEHICLE_FORM });
    setInsurance({ ...EMPTY_INSURANCE });
    setTriedSave(false);
    setInsuranceFile(null);
    setServiceFile(null);
    setInspectionFile(null);
    setUploadedSlots([]);
  };

  const updateField = (field: string, value: string) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "make") updated.model = "";
      return updated;
    });
  };

  // Once a car is saved (only its documents are left), its fields are no longer checked.
  const problems = pendingVehicleId ? {} : requiredProblems(formData);
  const insuranceOk = Object.keys(insuranceProblems(insurance)).length === 0;

  /** True when a phone step can move on; shows that step's problems if not. */
  const checkStep = (step: NewVehicleStepId): boolean => {
    const stepDef = NEW_VEHICLE_STEPS.find((s) => s.id === step);
    const missing = (stepDef?.fields ?? []).some((field) => problems[field as NewVehicleField]);
    const ok = !missing && (step !== "insurance" || pendingVehicleId !== null || insuranceOk);
    if (!ok) setTriedSave(true);
    return ok;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (Object.keys(problems).length > 0) {
      setTriedSave(true);
      toast.error(APP_MESSAGES.toastPleaseFillInAllRequiredFields);
      return;
    }
    const seats = parseSeats(formData.seats);
    if (!pendingVehicleId && !insuranceOk) {
      setTriedSave(true);
      toast.error("Check the insurance excess.");
      return;
    }

    setLoading(true);
    let savedVehicleId = pendingVehicleId;
    try {
      // ✅ Parse features: split by comma, trim each, drop empties, or null if blank.
      const featuresList = formData.features
        ? formData.features
            .split(",")
            .map((f) => f.trim())
            .filter(Boolean)
        : null;

      const payload: VehicleCreate = {
        make: formData.make,
        model: formData.model,
        year: parseInt(formData.year) || currentYear,
        plate_number: formData.plate_number,
        vin: formData.vin || null,
        body_type: formData.body_type,
        seats: seats ?? 0,
        daily_rate: parseFloat(formData.daily_rate) || 0,
        deposit_amount: parseFloat(formData.deposit_amount) || 0,
        current_mileage: formData.current_mileage ? parseInt(formData.current_mileage) : 0,
        next_service_km: formData.next_service_km ? parseInt(formData.next_service_km) : null,
        insurance_number: formData.insurance_number || null,
        insurance_expiry: formData.insurance_expiry.trim() === "" ? null : formData.insurance_expiry,
        ...insurancePayload(insurance),
        notes: formData.notes || null,
        features: featuresList, // ✅ NEW: Send as string[] | null
      };

      let vehicleId = pendingVehicleId;
      if (!vehicleId) {
        const newVehicle = await vehiclesApi.create(payload);
        vehicleId = newVehicle.id;
        savedVehicleId = vehicleId;
        setPendingVehicleId(vehicleId);
        vehicleDraft.saveNow({ ...vehicleDraftData, pendingVehicleId: vehicleId });
        window.dispatchEvent(new CustomEvent("vehicle:created"));
      }

      const uploads = [
        { slot: "insurance", file: insuranceFile, upload: vehiclesApi.uploadInsuranceDoc },
        { slot: "inspection", file: inspectionFile, upload: vehiclesApi.uploadInspectionDoc },
        { slot: "service", file: serviceFile, upload: vehiclesApi.uploadServiceDoc },
      ];
      let completedSlots = [...uploadedSlots];
      for (const item of uploads) {
        if (!item.file || completedSlots.includes(item.slot)) continue;
        await item.upload(vehicleId, item.file);
        completedSlots = [...completedSlots, item.slot];
        setUploadedSlots(completedSlots);
        vehicleDraft.saveNow({ ...vehicleDraftData, pendingVehicleId: vehicleId, uploadedSlots: completedSlots });
      }

      vehicleDraft.clear();
      setFormData({ ...EMPTY_VEHICLE_FORM });
      setPendingVehicleId(null);
      setUploadedSlots([]);
      setInsuranceFile(null);
      setServiceFile(null);
      setInspectionFile(null);
      setInsurance({ ...EMPTY_INSURANCE });
      setTriedSave(false);
      // One message for the whole thing (the car, then its documents).
      const carName = [formData.make, formData.model].filter(Boolean).join(" ") || "The car";
      toast.success(`${carName} added to your fleet.`);

      if (onDone) onDone();
      else router.push("/dashboard/fleet");
    } catch (error: unknown) {
      // The server says why (e.g. "KDA 001A is already in your fleet.").
      const detail = getApiErrorMessage(error, APP_MESSAGES.toastFailedToAddVehicle);
      toast.error(savedVehicleId ? APP_MESSAGE_TEMPLATES.vehicleAlreadySaved(savedVehicleId, detail) : detail);
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    formData,
    insurance,
    setInsurance,
    triedSave,
    insuranceFile,
    setInsuranceFile: replaceDocument("insurance", setInsuranceFile),
    serviceFile,
    setServiceFile: replaceDocument("service", setServiceFile),
    inspectionFile,
    setInspectionFile: replaceDocument("inspection", setInspectionFile),
    pendingVehicleId,
    draftReady: vehicleDraft.ready,
    draftStorageAvailable: vehicleDraft.storageAvailable,
    clearDraft,
    updateField,
    handleSubmit,
    /** Messages for missing required fields; shown once a save or Next was tried. */
    problems: triedSave ? problems : {},
    /** Missing required fields right now (for the checklist), whether or not shown. */
    missing: problems,
    insuranceOk,
    checkStep,
    uploadedSlots,
    /** Hide the red messages again (a phone step starts clean). */
    clearErrors: () => setTriedSave(false),
  };
}

export type NewVehicleFormState = ReturnType<typeof useNewVehicleForm>;
