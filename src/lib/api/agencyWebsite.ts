// src/lib/api/agencyWebsite.ts
// The agency's own website (e.g. royride.com): its key, the requests customers
// send from it, and which cars are on it. Backend: app/website/staff_router.py.
import apiClient from "@/lib/api-client";
import type { WebsiteRequestStatus } from "@/lib/status";

export type WebsiteService = "self_drive" | "with_driver" | "airport_pickup";

export interface WebsiteRequest {
  id: number;
  status: WebsiteRequestStatus;
  service: WebsiteService;
  group_key: string | null;
  /** e.g. "Toyota Prado · 7 seats" — the model asked for; you choose the car. */
  car_label: string | null;
  pickup_place: string;
  pickup_at: string;
  return_at: string | null;
  flight: string | null;
  /** The price the website showed the customer (KES). */
  quoted_total: number | null;
  full_name: string;
  phone: string;
  email: string | null;
  emergency_name: string | null;
  emergency_phone: string | null;
  message: string | null;
  booking_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface WebsiteRequestList {
  items: WebsiteRequest[];
  counts: Record<WebsiteRequestStatus, number>;
}

export interface WebsiteKey {
  id: number;
  key_prefix: string;
  label: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export type HiddenReason =
  "switched_off" | "not_active" | "no_body_type" | "no_seats" | "no_daily_rate" | "insurance_expired";

export interface ListingCar {
  id: number;
  make: string;
  model: string;
  plate_number: string;
  /** Empty = on the website. */
  reasons: HiddenReason[];
}

export interface ListingCheck {
  listed: number;
  hidden: number;
  cars: ListingCar[];
}

export const agencyWebsiteApi = {
  requests: (status?: WebsiteRequestStatus): Promise<WebsiteRequestList> =>
    apiClient.get<WebsiteRequestList>("/website/enquiries", { params: { status } }).then((r) => r.data),

  setRequestStatus: (id: number, status: WebsiteRequestStatus): Promise<WebsiteRequest> =>
    apiClient.patch<WebsiteRequest>(`/website/enquiries/${id}`, { status }).then((r) => r.data),

  keys: (): Promise<WebsiteKey[]> => apiClient.get<WebsiteKey[]>("/website/keys").then((r) => r.data),

  /** The full key is in this reply only. */
  createKey: (label?: string): Promise<WebsiteKey & { key: string }> =>
    apiClient.post<WebsiteKey & { key: string }>("/website/keys", { label: label || null }).then((r) => r.data),

  revokeKey: (id: number): Promise<WebsiteKey> =>
    apiClient.post<WebsiteKey>(`/website/keys/${id}/revoke`).then((r) => r.data),

  listing: (): Promise<ListingCheck> => apiClient.get<ListingCheck>("/website/listing").then((r) => r.data),
};
