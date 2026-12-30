// src/lib/api/contracts.ts
import apiClient from "@/lib/api-client";
import { getContractShareUrl } from "@/lib/public-links";
import type { AxiosRequestConfig } from "axios";
import type { Contract, PublicContractView, PaginatedResponse } from "@/lib/types";

export type CheckVersionStatus = "valid" | "awaiting_signature" | "expired" | "cancelled";

export interface PublicContractCheck {
  agency: string | null;
  contract_number: string;
  booking_number: string | null;
  vehicle: string | null;
  plate: string | null;
  /** Initial and surname only ("J. Doe"). */
  renter: string | null;
  pickup_at: string | null;
  return_at: string | null;
  current_version: number;
  versions: {
    version: number;
    status: CheckVersionStatus;
    signed_at: string | null;
    replaced_at: string | null;
    has_original: boolean;
  }[];
}

export interface PublicSealMatch {
  matched: boolean;
  version?: number;
  status?: CheckVersionStatus;
  signed_at?: string | null;
  seal_code?: string;
}

export const contractsApi = {
  // ✅ Unwrap .items from PaginatedResponse, added page/page_size params
  list: (params?: { booking_id?: number; contract_status?: string; page?: number; page_size?: number }) =>
    apiClient.get<PaginatedResponse<Contract>>("/contracts/", { params }).then((r) => r.data.items),

  // ✅ Correct backend route /contracts/bookings/{id}/regenerate
  generateForBooking: (bookingId: number) =>
    apiClient.post<Contract>(`/contracts/bookings/${bookingId}/regenerate`, {}, { timeout: 60000 }).then((r) => r.data),

  // ✅ RENAMED: getById -> get (for consistency with other API files)
  get: (id: number, config?: AxiosRequestConfig) =>
    apiClient.get<Contract>(`/contracts/${id}`, config).then((r) => r.data),

  void: (id: number) => apiClient.post<Contract>(`/contracts/${id}/void`).then((r) => r.data),

  // ✅ FIXED: Added 60s timeout to prevent premature timeout during PDF generation
  regenerate: (bookingId: number) =>
    apiClient.post<Contract>(`/contracts/bookings/${bookingId}/regenerate`, {}, { timeout: 60000 }).then((r) => r.data),

  // ✅ 60s timeout so slow PDF regeneration isn't killed at 15s
  downloadPdf: (id: number) => apiClient.get(`/contracts/${id}/pdf`, { responseType: "blob", timeout: 60000 }),

  // ✅ share_url typed so the hook can build the full link
  generateShareLink: (id: number, config?: AxiosRequestConfig) =>
    apiClient
      .post<{ share_token: string; share_url: string; expires_at: string }>(`/contracts/${id}/share-link`, {}, config)
      .then((r) => ({
        ...r.data,
        share_url: getContractShareUrl(r.data.share_token, r.data.share_url),
      })),

  sendToClient: (id: number) => apiClient.post<Contract>(`/contracts/${id}/send-to-client`).then((r) => r.data),

  publicView: (token: string, config?: AxiosRequestConfig) =>
    apiClient.get<PublicContractView>(`/contracts/public/${token}`, config).then((r) => r.data),

  publicSign: (token: string, signature?: string) =>
    apiClient.post<{ message: string }>(`/contracts/public/${token}/sign`, { signature }).then((r) => r.data),

  // ✅ NEW: Submit the handover checklist + second signature (Step 2 of signing)
  publicSubmitHandover: (token: string, payload: { checklist: Record<string, boolean>; signature: string }) =>
    apiClient
      .post<{ message: string; handover_signed_at: string }>(`/contracts/public/${token}/handover`, payload)
      .then((r) => r.data),

  // The public check page (/check/<token>): every version and whether it is valid.
  publicCheck: (token: string, config?: AxiosRequestConfig) =>
    apiClient.get<PublicContractCheck>(`/contracts/public/check/${token}`, config).then((r) => r.data),

  /** Is the seal code printed on a copy genuine? */
  publicVerifySeal: (token: string, sealCode: string) =>
    apiClient
      .post<PublicSealMatch>(`/contracts/public/check/${token}/verify`, { seal_code: sealCode }, { skipToast: true })
      .then((r) => r.data),

  /** The original signed PDF, for a genuine seal code. */
  publicOriginalPdf: (token: string, sealCode: string) =>
    apiClient
      .post<Blob>(
        `/contracts/public/check/${token}/original`,
        { seal_code: sealCode },
        { responseType: "blob", timeout: 60000, skipToast: true }
      )
      .then((r) => r.data),

  // ✅ 60s timeout for the public PDF as well
  publicDownloadPdf: (token: string) =>
    apiClient.get(`/contracts/public/${token}/pdf`, { responseType: "blob", timeout: 60000 }),
};
