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

export function useNewVehicleForm() {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !pendingVehicleId &&
      (!formData.make ||
        !formData.model ||
        !formData.year ||
        !formData.plate_number ||
        !formData.daily_rate ||
        !formData.body_type)
    ) {
      toast.error(APP_MESSAGES.toastPleaseFillInAllRequiredFields);
      return;
    }
    const seats = parseSeats(formData.seats);
    if (!pendingVehicleId && seats === null) {
      toast.error("Enter the number of seats (1 to 60).");
      return;
    }
    if (!pendingVehicleId && Object.keys(insuranceProblems(insurance)).length > 0) {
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
        toast.success(APP_MESSAGES.toastVehicleAddedToFleetSuccessfully);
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
      toast.success(APP_MESSAGES.toastVehicleSetupComplete);

      router.push("/dashboard/fleet");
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
  };
}
