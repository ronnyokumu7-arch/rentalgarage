// src/lib/api/invoices.ts
import apiClient from "@/lib/api-client";
import { getInvoiceShareUrl } from "@/lib/public-links";
import type { AxiosRequestConfig } from "axios";
import type {
  Invoice,
  InvoiceCreate,
  InvoiceUpdate,
  InvoiceStatus,
  PaymentMethod,
  PaginatedResponse,
  PublicInvoiceView,
} from "@/lib/types";

export interface Quotation {
  id: number;
  tenant_id: number;
  vehicle_id: number;
  booking_id: number | null;
  client_id: number | null;
  quotation_number: string;
  status: "draft" | "sent" | "accepted" | "declined" | "expired" | "cancelled";
  client_name: string;
  client_email: string | null;
  client_phone: string;
  service_type: string;
  pickup_at: string;
  scheduled_return_at: string;
  amount_due: number;
  discount_amount: number;
  daily_rate: number;
  currency_code: string;
  notes: string | null;
  share_token: string;
  share_token_expires_at: string;
  accepted_at: string | null;
  pickup_location?: string | null;
  return_location?: string | null;
  destination?: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuotationCreate {
  client_name: string;
  client_email?: string;
  client_phone: string;
  vehicle_id: number;
  pickup_at: string;
  scheduled_return_at: string;
  service_type?: string;
  pickup_location?: string;
  return_location?: string;
  destination?: string;
  notes?: string;
}

export interface PublicQuotation {
  quotation_number: string;
  status: Quotation["status"];
  client_name: string;
  tenant_name: string;
  tenant_logo_url?: string | null;
  tenant_phone?: string | null;
  tenant_email?: string | null;
  /** Make and model only, shown "or similar": no particular car is promised. */
  vehicle_name: string;
  pickup_at: string;
  scheduled_return_at: string;
  pickup_location?: string | null;
  return_location?: string | null;
  destination?: string | null;
  amount_due: number | string;
  discount_amount: number | string;
  daily_rate: number | string;
  currency_code: string;
  notes?: string | null;
  accepted_at?: string | null;
  share_token_expires_at: string;
  client_id?: number | null;
  booking_id?: number | null;
  client_status?: string | null;
  client_verification_status?: string | null;
  client_verification_token?: string | null;
  invoice_token?: string | null;
  invoice_status?: string | null;
  invoice_amount_due?: number | string | null;
  invoice_amount_paid?: number | string | null;
  contract_token?: string | null;
  contract_status?: string | null;
  contract_signed?: boolean;
  handover_signed?: boolean;
}

export const quotationsApi = {
  list: () => apiClient.get<Quotation[]>("/quotations/").then((r) => r.data),
  create: (payload: QuotationCreate) => apiClient.post<Quotation>("/quotations/", payload).then((r) => r.data),
  publicView: (token: string) => apiClient.get<PublicQuotation>(`/quotations/public/${token}`).then((r) => r.data),
  acceptPublic: (token: string) =>
    apiClient.post<PublicQuotation>(`/quotations/public/${token}/accept`).then((r) => r.data),
  /** Staff booked an accepted quote the usual way: link the booking so the quote leaves the panel. */
  markBooked: (id: number, bookingId: number) =>
    apiClient.post<Quotation>(`/quotations/${id}/booked`, { booking_id: bookingId }).then((r) => r.data),
  /** Deletes a quote that never became a booking (and its Invited client, if they never signed up). */
  delete: (id: number) => apiClient.delete(`/quotations/${id}`),
};

export interface RecordPaymentPayload {
  amount: number;
  currency_code?: string;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}

export interface PublicPaymentPayload {
  amount: number;
  currency_code?: string;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}

export const invoicesApi = {
  // ✅ FIXED: Unwrap .items from PaginatedResponse, added page/page_size params
  list: (params?: { status?: InvoiceStatus; booking_id?: number; page?: number; page_size?: number }) =>
    apiClient.get<PaginatedResponse<Invoice>>("/invoices/", { params }).then((r) => r.data.items),

  getById: (id: number) => apiClient.get<Invoice>(`/invoices/${id}`).then((r) => r.data),

  create: (payload: InvoiceCreate) => apiClient.post<Invoice>("/invoices/", payload).then((r) => r.data),

  update: (id: number, payload: InvoiceUpdate) =>
    apiClient.patch<Invoice>(`/invoices/${id}`, payload).then((r) => r.data),

  void: (id: number) => apiClient.post<Invoice>(`/invoices/${id}/void`).then((r) => r.data),

  downloadPdf: (id: number) => apiClient.get(`/invoices/${id}/pdf`, { responseType: "blob", timeout: 60000 }),

  // ✅ FIXED: Added share_url to the return type to match the backend response
  generateShareLink: (id: number, config?: AxiosRequestConfig) =>
    apiClient
      .post<{ share_token: string; share_url: string; expires_at: string }>(`/invoices/${id}/share-link`, {}, config)
      .then((r) => ({
        ...r.data,
        share_url: getInvoiceShareUrl(r.data.share_token, r.data.share_url),
      })),

  // ✅ UPDATED: Explicitly type the return as PublicInvoiceView
  getByToken: (token: string, config?: AxiosRequestConfig) =>
    apiClient.get<PublicInvoiceView>(`/invoices/public/${token}`, config).then((r) => r.data),

  recordPayment: (invoiceId: number, payload: RecordPaymentPayload) =>
    apiClient.post(`/invoices/${invoiceId}/record-payment`, payload).then((r) => r.data),

  recordPaymentByToken: (token: string, payload: PublicPaymentPayload) =>
    apiClient.post<PublicInvoiceView>(`/invoices/public/${token}/pay`, payload).then((r) => r.data),

  downloadPdfByToken: (token: string) =>
    apiClient.get(`/invoices/public/${token}/pdf`, { responseType: "blob", timeout: 60000 }),

  // =============================================================================
  // ✅ LIFECYCLE: Public quotation actions (client-driven, token-scoped, no auth)
  // =============================================================================

  /**
   * ✅ Client accepts the quotation:
   *   quotation→invoice (due=start) + booking pending→confirmed +
   *   auto-contract (+ background PDF). ONE atomic commit.
   */
  acceptPublic: (token: string) =>
    apiClient.post<PublicInvoiceView>(`/invoices/public/${token}/accept`).then((r) => r.data),

  confirmBookingPublic: (token: string) =>
    apiClient.post<PublicInvoiceView>(`/invoices/public/${token}/confirm`).then((r) => r.data),

  /**
   * ✅ Client cancels: booking→cancelled (reason=client_cancelled) + invoice void.
   */
  cancelPublic: (token: string) => apiClient.post<Invoice>(`/invoices/public/${token}/cancel`).then((r) => r.data),

  /**
   * ✅ Client reschedules: re-prices server-side + resets to quotation for re-accept.
   */
  reschedulePublic: (token: string, payload: { pickup_at: string; scheduled_return_at: string }) =>
    apiClient.post<Invoice>(`/invoices/public/${token}/reschedule`, payload).then((r) => r.data),
};
