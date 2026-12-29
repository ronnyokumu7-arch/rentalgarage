// src/lib/api/clientProfile.ts
// The agency's client page: money and trips at a glance, and the client's bookings.
// Quiet calls (no automatic toasts): the page shows its own empty states.
import apiClient from "@/lib/api-client";
import type { Booking, PaginatedResponse } from "@/lib/types";

const quiet = { skipToast: true } as const;

export interface ClientSummary {
  billed: number;
  paid: number;
  owed: number;
  overdue: number;
  open_invoices: number;
  trips_completed: number;
  trips_upcoming: number;
  trips_active: number;
  first_trip_at: string | null;
  last_trip_at: string | null;
}

export const clientProfileApi = {
  summary: (clientId: number) =>
    apiClient.get<ClientSummary>(`/clients/${clientId}/summary`, quiet).then((r) => r.data),

  bookings: (clientId: number) =>
    apiClient
      .get<PaginatedResponse<Booking>>("/bookings/", { ...quiet, params: { client_id: clientId, page_size: 100 } })
      .then((r) => r.data.items),
};
