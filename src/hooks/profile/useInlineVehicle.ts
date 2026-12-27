import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { confirmAction } from "@/lib/utils/confirmAction";
// src/hooks/profile/useInlineVehicle.ts
import { useState, useEffect, useRef } from "react";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { Vehicle } from "@/lib/types";
import toast from "@/lib/notifications";
import { parseSeats } from "@/lib/fleet/body-types";

const DOC_LABEL = { insurance: "Insurance", inspection: "Inspection report", service: "Service record" } as const;

export function useInlineVehicle(vehicle: Vehicle, onRefresh?: () => void) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [viewingImage, setViewingImage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year,
    plate_number: vehicle.plate_number,
    vin: vehicle.vin || "",
    body_type: vehicle.body_type ?? "",
    seats: vehicle.seats ? String(vehicle.seats) : "",
    daily_rate: vehicle.daily_rate,
    current_mileage: vehicle.current_mileage,
    next_service_km: vehicle.next_service_km || 0,
    insurance_number: vehicle.insurance_number || "",
    insurance_expiry: vehicle.insurance_expiry ? vehicle.insurance_expiry.split("T")[0] : "",
    notes: vehicle.notes || "",
  });

  // Refs for hidden file inputs
  const insuranceRef = useRef<HTMLInputElement>(null);
  const serviceRef = useRef<HTMLInputElement>(null);
  const inspectionRef = useRef<HTMLInputElement>(null);

  // Reset form when vehicle changes
  useEffect(() => {
    setFormData({
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      plate_number: vehicle.plate_number,
      vin: vehicle.vin || "",
      body_type: vehicle.body_type ?? "",
      seats: vehicle.seats ? String(vehicle.seats) : "",
      daily_rate: vehicle.daily_rate,
      current_mileage: vehicle.current_mileage,
      next_service_km: vehicle.next_service_km || 0,
      insurance_number: vehicle.insurance_number || "",
      insurance_expiry: vehicle.insurance_expiry ? vehicle.insurance_expiry.split("T")[0] : "",
      notes: vehicle.notes || "",
    });
    setIsEditing(false);
  }, [vehicle.id]);

  const isInsuranceExpired = formData.insurance_expiry && new Date(formData.insurance_expiry) < new Date();

  const handleSave = async () => {
    const seats = parseSeats(formData.seats);
    if (formData.seats.trim() && seats === null) {
      toast.error("Seats must be a whole number from 1 to 60.");
      return;
    }
    setIsSaving(true);
    try {
      await vehiclesApi.update(vehicle.id, {
        make: formData.make,
        model: formData.model,
        year: formData.year,
        plate_number: formData.plate_number,
        vin: formData.vin || null,
        ...(formData.body_type ? { body_type: formData.body_type } : {}),
        ...(seats !== null ? { seats } : {}),
        daily_rate: formData.daily_rate,
        current_mileage: formData.current_mileage,
        next_service_km: formData.next_service_km || null,
        insurance_number: formData.insurance_number || null,
        insurance_expiry: formData.insurance_expiry ? new Date(formData.insurance_expiry).toISOString() : null,
        notes: formData.notes || null,
      });
      toast.success(APP_MESSAGES.toastVehicleDetailsUpdatedSuccessfully);
      setIsEditing(false);

      // ✅ AUTO-REFRESH: notify fleet list to refetch (cross-context update)
      window.dispatchEvent(new CustomEvent("vehicle:updated", { detail: { vehicleId: vehicle.id } }));
    } catch {
      toast.error(APP_MESSAGES.toastFailedToUpdateVehicleDetails);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusAction = async (action: "activate" | "maintenance" | "reactivate" | "retire") => {
    if (!(await confirmAction(`Are you sure you want to ${action.replace(/_/g, " ")} this vehicle?`))) return;
    setIsActionLoading(true);
    try {
      if (action === "activate") await vehiclesApi.activate(vehicle.id);
      else if (action === "maintenance") await vehiclesApi.sendToMaintenance(vehicle.id);
      else if (action === "reactivate") await vehiclesApi.reactivate(vehicle.id);
      else if (action === "retire") await vehiclesApi.retire(vehicle.id);

      toast.success(APP_MESSAGE_TEMPLATES.vehicleActionSucceeded(action));

      // ✅ AUTO-REFRESH: notify fleet list to refetch (cross-context status change)
      window.dispatchEvent(new CustomEvent("vehicle:updated", { detail: { vehicleId: vehicle.id } }));
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGE_TEMPLATES.vehicleActionFailedFormatted(action, true));
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDocUpload = async (docType: "insurance" | "inspection" | "service", file: File) => {
    setUploadingDoc(docType);
    try {
      if (docType === "insurance") await vehiclesApi.uploadInsuranceDoc(vehicle.id, file);
      if (docType === "inspection") await vehiclesApi.uploadInspectionDoc(vehicle.id, file);
      if (docType === "service") await vehiclesApi.uploadServiceDoc(vehicle.id, file);
      toast.success(APP_MESSAGE_TEMPLATES.vehicleDocumentUploaded(DOC_LABEL[docType]));
      onRefresh?.();
      window.dispatchEvent(new CustomEvent("vehicle:updated", { detail: { vehicleId: vehicle.id } }));
    } catch (error: unknown) {
      const detail = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      toast.error(detail || APP_MESSAGE_TEMPLATES.vehicleDocumentUploadFailed(docType));
    } finally {
      setUploadingDoc(null);
    }
  };

  return {
    isEditing,
    setIsEditing,
    isSaving,
    isActionLoading,
    uploadingDoc,
    viewingImage,
    setViewingImage,
    formData,
    setFormData,
    isInsuranceExpired,
    insuranceRef,
    serviceRef,
    inspectionRef,
    handleSave,
    handleStatusAction,
    handleDocUpload,
  };
}
