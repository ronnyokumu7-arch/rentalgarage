import apiClient from "@/lib/api-client";
import type { AxiosRequestConfig } from "axios";
import type { Vehicle, VehicleCreate, VehicleUpdate, Booking, PaginatedResponse } from "@/lib/types";

export interface MileageUpdatePayload {
  current_mileage: number;
  next_service_km?: number | null;
}

export const vehiclesApi = {
  list: (params?: { status?: string; page?: number; page_size?: number; include_archived?: boolean }) =>
    apiClient.get<PaginatedResponse<Vehicle>>("/vehicles/", { params }).then((r) => r.data.items),

  listArchived: (params?: { status?: string; page?: number; page_size?: number }) =>
    apiClient.get<PaginatedResponse<Vehicle>>("/vehicles/archived", { params }).then((r) => r.data.items),

  get: (id: number, config?: AxiosRequestConfig) =>
    apiClient.get<Vehicle>(`/vehicles/${id}`, config).then((r) => r.data),

  create: (data: VehicleCreate) =>
    apiClient.post<Vehicle>("/vehicles", data).then((r) => r.data),

  update: (id: number, data: VehicleUpdate) =>
    apiClient.patch<Vehicle>(`/vehicles/${id}`, data).then((r) => r.data),

  delete: (id: number) =>
    apiClient.delete(`/vehicles/${id}`),

  activate: (id: number) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/activate`).then((r) => r.data),

  sendToMaintenance: (id: number) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/maintenance`).then((r) => r.data),

  reactivate: (id: number) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/reactivate`).then((r) => r.data),

  retire: (id: number) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/retire`).then((r) => r.data),

  archive: (id: number) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/archive`).then((r) => r.data),

  restore: (id: number) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/restore`).then((r) => r.data),

  getBookings: (vehicleId: number, config?: AxiosRequestConfig) =>
    apiClient.get<PaginatedResponse<Booking>>("/bookings", { ...config, params: { vehicle_id: vehicleId } }).then((r) => r.data.items),

  updateMileage: (id: number, data: MileageUpdatePayload) =>
    apiClient.patch<Vehicle>(`/vehicles/${id}/update-mileage`, data).then((r) => r.data),

  uploadInsuranceDoc: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post(`/vehicles/${id}/upload-insurance`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  uploadRegistrationDoc: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post(`/vehicles/${id}/upload-registration`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  uploadServiceDoc: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post(`/vehicles/${id}/upload-service`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  uploadInspectionDoc: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post(`/vehicles/${id}/upload-inspection`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

};
