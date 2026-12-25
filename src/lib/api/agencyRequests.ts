// src/lib/api/agencyRequests.ts
// Demo requests from the landing site (rentalgarage.co.ke/request-demo), for super-admins.
import apiClient from "@/lib/api-client";
import type { AgencyRequestStatus } from "@/lib/status";

export type FleetSize = "1-5" | "6-15" | "16-40" | "41+";

export interface AgencyRequest {
  id: number;
  agency_name: string;
  contact_name: string;
  email: string;
  phone: string;
  fleet_size: FleetSize;
  town: string;
  message: string | null;
  status: AgencyRequestStatus;
  review_note: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  /** The agency created from this request. */
  tenant_id: number | null;
  created_at: string;
}

export interface AgencyRequestList {
  items: AgencyRequest[];
  total: number;
  page: number;
  page_size: number;
  counts: Record<AgencyRequestStatus, number>;
}

export interface AgencyRequestReview {
  status: AgencyRequestStatus;
  review_note?: string | null;
  tenant_id?: number | null;
}

export const agencyRequestsApi = {
  list: (status?: AgencyRequestStatus, page = 1): Promise<AgencyRequestList> =>
    apiClient
      .get<AgencyRequestList>("/agency-requests", { params: { status, page, page_size: 100 } })
      .then((r) => r.data),

  get: (id: number): Promise<AgencyRequest> =>
    apiClient.get<AgencyRequest>(`/agency-requests/${id}`).then((r) => r.data),

  review: (id: number, body: AgencyRequestReview): Promise<AgencyRequest> =>
    apiClient.patch<AgencyRequest>(`/agency-requests/${id}`, body).then((r) => r.data),
};
