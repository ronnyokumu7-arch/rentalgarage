// src/lib/api/refunds.ts
// Money paid back to clients, for the Payments list. Recording, keeping and undoing
// refunds happen on the booking page (refundApi in lib/api/bookingDetail.ts).
import apiClient from "@/lib/api-client";
import type { PaymentMethod } from "@/lib/types";
import type { StaffPaymentMethod } from "@/lib/api/bookingDetail";

export interface RefundListItem {
  id: number;
  booking_id: number | null;
  booking_number: string | null;
  client_id: number | null;
  client_name: string | null;
  amount: number;
  currency_code: string;
  kind: "paid" | "kept";
  method: PaymentMethod | null;
  reference: string | null;
  reason: string | null;
  status: "completed" | "void";
  paid_at: string;
  recorded_by_name: string | null;
  void_reason: string | null;
  voided_at: string | null;
}

export interface GiveBackInput {
  amount: number;
  method: StaffPaymentMethod;
  reference?: string;
  /** Required: it goes on the invoice's discount and the booking's history. */
  reason: string;
}

export const refundsApi = {
  /** Money that went back to clients, newest first (undone ones too). Not decisions to keep money. */
  list: () => apiClient.get<RefundListItem[]>("/refunds/").then((r) => r.data),
  /** Money back on a settled booking: lowers its invoice by that much and records the refund, in one save. */
  giveBack: (bookingId: number, input: GiveBackInput) =>
    apiClient
      .post<RefundListItem>(`/refunds/bookings/${bookingId}/give-back`, input, { skipToast: true })
      .then((r) => r.data),
};
