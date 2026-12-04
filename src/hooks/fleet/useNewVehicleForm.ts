// src/hooks/fleet/useNewVehicleForm.ts
import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "@/lib/notifications";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { VehicleCreate } from "@/lib/types";
import { useAuth } from "@/context/auth-context";
import { useSessionDraft } from "@/hooks/useSessionDraft";

export const CAR_DATA: Record<string, string[]> = {
  Toyota: ["Vitz", "Filder", "Axio", "RAV4", "Vanguard", "Prado", "Hilux", "Corolla", "Harrier", "Land Cruiser V8", "Noah", "Voxy", "Alphard", "Vellfire"],
  Nissan: ["X-Trail", "Navara", "Patrol", "Note", "Sunny", "Juke", "Kicks", "Serena"],
  Honda: ["Civic", "CR-V", "Accord", "Fit", "HR-V", "Vezel", "Stepwgn", "Spada"],
  Mazda: ["CX-5", "CX-3", "CX-8", "Demio", "Axela", "Atenza", "Verisa"],
  Subaru: ["Forester", "Impreza", "Outback", "XV", "Legacy"],
  Mitsubishi: ["Pajero", "Outlander", "L200", "Eclipse Cross", "Canter"],
  Volkswagen: ["Golf", "Polo", "Tiguan", "Passat", "Amarok", "Caddy"],
  Ford: ["Ranger", "Everest", "Focus", "Fiesta", "Transit"],
  Mercedes: ["C-Class", "E-Class", "G-Wagon", "GLC", "GLE", "Sprinter"],
  BMW: ["3 Series", "5 Series", "X3", "X5", "X1", "X7"],
  Hyundai: ["Tucson", "Santa Fe", "Elantra", "i10", "Creta", "H1"],
  Kia: ["Sportage", "Sorento", "Picanto", "Rio", "Seltos", "Carnival"],
  Suzuki: ["Swift", "Vitara", "Jimny", "Alto", "Celerio"],
  Isuzu: ["D-Max", "MU-X", "N-Series", "F-Series"],
  LandRover: ["Defender", "Discovery", "Range Rover", "Evoque", "Freelander"],
  Renault: ["Koleos", "Duster", "Kadja", "Kiger"]
};

export const currentYear = new Date().getFullYear();
export const YEARS = Array.from({ length: currentYear - 2013 + 1 }, (_, i) => currentYear - i);

const EMPTY_VEHICLE_FORM = {
  make: "", model: "", year: "", plate_number: "", vin: "",
  daily_rate: "", current_mileage: "", next_service_km: "",
  insurance_number: "", insurance_expiry: "", notes: "", features: "",
};

export function useNewVehicleForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  
  const [insuranceFile, setInsuranceFile] = useState<File | null>(null);
  const [registrationFile, setRegistrationFile] = useState<File | null>(null);
  const [inspectionFile, setInspectionFile] = useState<File | null>(null);

  const [formData, setFormData] = useState({ ...EMPTY_VEHICLE_FORM });
  const [pendingVehicleId, setPendingVehicleId] = useState<number | null>(null);
  const [uploadedSlots, setUploadedSlots] = useState<string[]>([]);
  const vehicleDraftKey = user?.id && user.tenant_id ? `rg:draft:vehicle:${user.tenant_id}:${user.id}` : null;
  const vehicleDraftData = { formData, pendingVehicleId, uploadedSlots };
  const vehicleDraft = useSessionDraft(vehicleDraftKey, vehicleDraftData, (saved) => {
    setFormData({ ...EMPTY_VEHICLE_FORM, ...saved.formData });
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
    setInsuranceFile(null);
    setRegistrationFile(null);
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
    
    if (!pendingVehicleId && (!formData.make || !formData.model || !formData.year || !formData.plate_number || !formData.daily_rate)) {
      toast.error(APP_MESSAGES.toastPleaseFillInAllRequiredFields);
      return;
    }

    setLoading(true);
    let savedVehicleId = pendingVehicleId;
    try {
      // ✅ Parse features: split by comma, trim each, drop empties, or null if blank.
      const featuresList = formData.features
        ? formData.features.split(",").map(f => f.trim()).filter(Boolean)
        : null;

      const payload: VehicleCreate = {
        make: formData.make,
        model: formData.model,
        year: parseInt(formData.year) || currentYear,
        plate_number: formData.plate_number,
        vin: formData.vin || null,
        daily_rate: parseFloat(formData.daily_rate) || 0,
        current_mileage: formData.current_mileage ? parseInt(formData.current_mileage) : 0,
        next_service_km: formData.next_service_km ? parseInt(formData.next_service_km) : null,
        insurance_number: formData.insurance_number || null,
        insurance_expiry: formData.insurance_expiry.trim() === "" ? null : formData.insurance_expiry,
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
        window.dispatchEvent(new CustomEvent('vehicle:created'));
      }

      const uploads = [
        { slot: "insurance", file: insuranceFile, upload: vehiclesApi.uploadInsuranceDoc },
        { slot: "registration", file: registrationFile, upload: vehiclesApi.uploadRegistrationDoc },
        { slot: "inspection", file: inspectionFile, upload: vehiclesApi.uploadInspectionDoc },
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
      setRegistrationFile(null);
      setInspectionFile(null);
      toast.success(APP_MESSAGES.toastVehicleSetupComplete);

      router.push("/dashboard/fleet");
    } catch (error: any) {
      const detail = error.response?.data?.detail;
      toast.error(savedVehicleId
        ? APP_MESSAGE_TEMPLATES.vehicleAlreadySaved(savedVehicleId, detail)
        : detail || APP_MESSAGES.toastFailedToAddVehicle);
    } finally {
      setLoading(false);
    }
  };

  return {
    loading, formData,
    insuranceFile, setInsuranceFile: replaceDocument("insurance", setInsuranceFile),
    registrationFile, setRegistrationFile: replaceDocument("registration", setRegistrationFile),
    inspectionFile, setInspectionFile: replaceDocument("inspection", setInspectionFile),
    pendingVehicleId, draftReady: vehicleDraft.ready,
    draftStorageAvailable: vehicleDraft.storageAvailable,
    clearDraft, updateField, handleSubmit,
  };
}
