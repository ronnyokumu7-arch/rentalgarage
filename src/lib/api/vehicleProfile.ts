// src/lib/api/vehicleProfile.ts
// A car's page: its photos, its documents and (for admins) its partner owner.
// Quiet calls (no automatic toasts): the page shows its own messages.
import apiClient from "@/lib/api-client";
import type { Vehicle } from "@/lib/types";

const quiet = { skipToast: true } as const;
const multipart = { ...quiet, headers: { "Content-Type": "multipart/form-data" } };

export interface VehiclePhoto {
  id: number;
  url: string;
  position: number;
  is_cover: boolean;
}

export interface VehicleOwner {
  partner_id: number;
  full_name: string;
  phone_number: string | null;
  /** What the agency pays the partner, per day or per month (rate_type). */
  rate: number;
  rate_type: "daily" | "monthly" | string;
  earns_from: string | null;
  assigned_at: string | null;
}

export type VehicleDocumentKind = "insurance" | "inspection" | "service";

const fileForm = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return form;
};

export const vehicleProfileApi = {
  photos: (vehicleId: number) =>
    apiClient.get<VehiclePhoto[]>(`/vehicles/${vehicleId}/photos`, quiet).then((r) => r.data),

  addPhoto: (vehicleId: number, file: File) =>
    apiClient.post<VehiclePhoto[]>(`/vehicles/${vehicleId}/photos`, fileForm(file), multipart).then((r) => r.data),

  removePhoto: (vehicleId: number, photoId: number) =>
    apiClient.delete<VehiclePhoto[]>(`/vehicles/${vehicleId}/photos/${photoId}`, quiet).then((r) => r.data),

  setCover: (vehicleId: number, photoId: number) =>
    apiClient.post<VehiclePhoto[]>(`/vehicles/${vehicleId}/photos/${photoId}/cover`, null, quiet).then((r) => r.data),

  uploadDocument: (vehicleId: number, kind: VehicleDocumentKind, file: File) =>
    apiClient.post<Vehicle>(`/vehicles/${vehicleId}/upload-${kind}`, fileForm(file), multipart).then((r) => r.data),

  owner: (vehicleId: number) =>
    apiClient
      .get<{ owner: VehicleOwner | null }>(`/partners/vehicles/${vehicleId}/owner`, quiet)
      .then((r) => r.data.owner),
};
