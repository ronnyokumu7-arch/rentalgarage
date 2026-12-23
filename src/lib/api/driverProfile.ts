// src/lib/api/driverProfile.ts
// Extra reads for the agency's driver page. Quiet: the page shows its own empty states.
import apiClient from "@/lib/api-client";
import type { Driver, DriverUpdate } from "@/lib/types";

const quiet = { skipToast: true } as const;

/** One booking a driver is assigned to. No prices. */
export interface DriverTrip {
  id: number;
  booking_number: string;
  status: string;
  service_type: string;
  start_date: string;
  end_date: string;
  billable_days: number | null;
  vehicle_name: string | null;
  vehicle_plate: string | null;
  client_name: string | null;
}

export const driverProfileApi = {
  driver: (driverId: number) => apiClient.get<Driver>(`/drivers/${driverId}`, quiet).then((r) => r.data),
  /** Quiet: the edit window shows the server's message itself. */
  update: (driverId: number, data: DriverUpdate) =>
    apiClient.patch<Driver>(`/drivers/${driverId}`, data, quiet).then((r) => r.data),
  archive: (driverId: number) =>
    apiClient.post<Driver>(`/drivers/${driverId}/archive`, null, quiet).then((r) => r.data),
  restore: (driverId: number) =>
    apiClient.post<Driver>(`/drivers/${driverId}/restore`, null, quiet).then((r) => r.data),
  startVerification: (driverId: number) =>
    apiClient
      .post<{ verification_link: string; expires_at: string }>(`/drivers/${driverId}/start-verification`, null, quiet)
      .then((r) => r.data),
  trips: (driverId: number) => apiClient.get<DriverTrip[]>(`/drivers/${driverId}/trips`, quiet).then((r) => r.data),
};
