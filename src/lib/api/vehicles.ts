import apiClient from "@/lib/api-client";
import type { AxiosRequestConfig } from "axios";
import type { Vehicle, VehicleCreate, VehicleUpdate, Booking, PaginatedResponse } from "@/lib/types";

export interface MileageUpdatePayload {
  current_mileage: number;
  next_service_km?: number | null;
}

type VehicleListParams = { status?: string; page?: number; page_size?: number; include_archived?: boolean };

/** Largest page the server gives (app/routers/vehicle/management.py). */
const MAX_PAGE_SIZE = 200;

/**
 * Cars from a list endpoint. Asking for a `page` returns just that page; otherwise
 * every page is fetched, so an agency with more than one page of cars sees them all.
 */
async function listCars(url: string, params: VehicleListParams = {}): Promise<Vehicle[]> {
  if (params.page !== undefined) {
    return (await apiClient.get<PaginatedResponse<Vehicle>>(url, { params })).data.items;
  }
  const pageSize = Math.min(params.page_size ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE);
  const cars: Vehicle[] = [];
  for (let page = 1; ; page += 1) {
    const { data } = await apiClient.get<PaginatedResponse<Vehicle>>(url, {
      params: { ...params, page, page_size: pageSize },
    });
    cars.push(...data.items);
    // `total` is every car the list holds; stop once we have them (or a page comes back empty).
    if (data.items.length === 0 || cars.length >= data.total) return cars;
  }
}

export const vehiclesApi = {
  list: (params?: VehicleListParams) => listCars("/vehicles/", params),

  listArchived: (params?: Omit<VehicleListParams, "include_archived">) => listCars("/vehicles/archived", params),

  get: (id: number, config?: AxiosRequestConfig) =>
    apiClient.get<Vehicle>(`/vehicles/${id}`, config).then((r) => r.data),

  create: (data: VehicleCreate) => apiClient.post<Vehicle>("/vehicles/", data).then((r) => r.data),

  update: (id: number, data: VehicleUpdate) => apiClient.patch<Vehicle>(`/vehicles/${id}`, data).then((r) => r.data),

  delete: (id: number) => apiClient.delete(`/vehicles/${id}`),

  activate: (id: number) => apiClient.post<Vehicle>(`/vehicles/${id}/activate`).then((r) => r.data),

  sendToMaintenance: (id: number) => apiClient.post<Vehicle>(`/vehicles/${id}/maintenance`).then((r) => r.data),

  reactivate: (id: number) => apiClient.post<Vehicle>(`/vehicles/${id}/reactivate`).then((r) => r.data),

  retire: (id: number) => apiClient.post<Vehicle>(`/vehicles/${id}/retire`).then((r) => r.data),

  archive: (id: number, config?: AxiosRequestConfig) =>
    apiClient.post<Vehicle>(`/vehicles/${id}/archive`, undefined, config).then((r) => r.data),

  restore: (id: number) => apiClient.post<Vehicle>(`/vehicles/${id}/restore`).then((r) => r.data),

  getBookings: (vehicleId: number, config?: AxiosRequestConfig) =>
    apiClient
      .get<PaginatedResponse<Booking>>("/bookings/", { ...config, params: { vehicle_id: vehicleId } })
      .then((r) => r.data.items),

  updateMileage: (id: number, data: MileageUpdatePayload) =>
    apiClient.patch<Vehicle>(`/vehicles/${id}/update-mileage`, data).then((r) => r.data),

  uploadInsuranceDoc: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post(`/vehicles/${id}/upload-insurance`, formData, {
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
