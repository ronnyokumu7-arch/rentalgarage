// src/lib/payments/rows.ts
// The Payments list holds money in (payments) and money out (refunds paid back) in
// one list. A refund row borrows the payment shape so the table, filters and CSV
// treat both alike: its id is the refund's id made negative, so it never clashes
// with a payment's, and refund_id keeps the real one.
import { ArrowUUpLeft, Prohibit } from "@phosphor-icons/react/ssr";
import type { RefundListItem } from "@/lib/api/refunds";
import { PAYMENT_STATUS, type StatusMap } from "@/lib/status";
import type { Payment, PaymentStatus } from "@/lib/types";

/** What a refund row says: paid back, or paid back and then undone. */
export type RefundRowStatus = "paid_back" | "refund_undone";
export type PaymentRowStatus = PaymentStatus | RefundRowStatus;

export type PaymentRow = Omit<Payment, "status"> & {
  status: PaymentRowStatus;
  /** Set on money paid back: the refund's own id. */
  refund_id?: number;
  booking_number?: string | null;
  reason?: string | null;
};

export const REFUND_ROW_STATUSES: readonly RefundRowStatus[] = ["paid_back", "refund_undone"];

export const PAYMENT_ROW_STATUS: StatusMap<PaymentRowStatus> = {
  ...PAYMENT_STATUS,
  paid_back: { label: "Paid back", tone: "info", icon: ArrowUUpLeft, hint: "Money that went back to the client" },
  refund_undone: { label: "Refund undone", tone: "neutral", icon: Prohibit, hint: "Recorded by mistake, then undone" },
};

export const isPaidBack = (row: PaymentRow) => row.refund_id !== undefined;

export function refundRow(r: RefundListItem): PaymentRow {
  return {
    id: -r.id,
    refund_id: r.id,
    invoice_id: 0,
    tenant_id: 0,
    amount: r.amount,
    currency_code: r.currency_code,
    method: r.method ?? "manual",
    reference: r.reference,
    status: r.status === "void" ? "refund_undone" : "paid_back",
    paid_at: r.paid_at,
    recorded_by: null,
    notes: r.reason,
    created_at: r.paid_at,
    booking_id: r.booking_id,
    booking_number: r.booking_number,
    invoice_number: null,
    client_id: r.client_id,
    client_name: r.client_name,
    reason: r.reason,
  };
}

/** Newest first, money in and out together. */
export const byNewest = (a: PaymentRow, b: PaymentRow) =>
  new Date(b.paid_at || b.created_at).getTime() - new Date(a.paid_at || a.created_at).getTime();
