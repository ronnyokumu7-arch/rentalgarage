// src/lib/api/contracts.ts
import apiClient from "@/lib/api-client";
import { getContractShareUrl } from "@/lib/public-links";
import type { AxiosRequestConfig } from "axios";
import type { Contract, PublicContractView, PaginatedResponse } from "@/lib/types";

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

  void: (id: number) =>
    apiClient.post<Contract>(`/contracts/${id}/void`).then((r) => r.data),

  // ✅ FIXED: Added 60s timeout to prevent premature timeout during PDF generation
  regenerate: (bookingId: number) =>
    apiClient.post<Contract>(`/contracts/bookings/${bookingId}/regenerate`, {}, { timeout: 60000 }).then((r) => r.data),

  // ✅ 60s timeout so slow PDF regeneration isn't killed at 15s
  downloadPdf: (id: number) =>
    apiClient.get(`/contracts/${id}/pdf`, { responseType: "blob", timeout: 60000 }),

  // ✅ share_url typed so the hook can build the full link
  generateShareLink: (id: number, config?: AxiosRequestConfig) =>
    apiClient.post<{ share_token: string; share_url: string; expires_at: string }>(
      `/contracts/${id}/share-link`,
      {},
      config
    ).then((r) => ({
      ...r.data,
      share_url: getContractShareUrl(r.data.share_token, r.data.share_url),
    })),

  sendToClient: (id: number) =>
    apiClient.post<Contract>(`/contracts/${id}/send-to-client`).then((r) => r.data),

  publicView: (token: string, config?: AxiosRequestConfig) =>
    apiClient.get<PublicContractView>(`/contracts/public/${token}`, config).then((r) => r.data),

  publicSign: (token: string, signature?: string) =>
    apiClient.post<{ message: string }>(`/contracts/public/${token}/sign`, { signature }).then((r) => r.data),

  // ✅ NEW: Submit the handover checklist + second signature (Step 2 of signing)
  publicSubmitHandover: (
    token: string,
    payload: { checklist: Record<string, boolean>; signature: string }
  ) =>
    apiClient.post<{ message: string; handover_signed_at: string }>(
      `/contracts/public/${token}/handover`,
      payload
    ).then((r) => r.data),

  // ✅ 60s timeout for the public PDF as well
  publicDownloadPdf: (token: string) =>
    apiClient.get(`/contracts/public/${token}/pdf`, { responseType: "blob", timeout: 60000 }),
};
