// src/lib/api/bookingDetail.ts
// The agency's booking page: the booking at a glance (contract, money, what blocks
// the trip, history) and the actions taken from the page.
// Quiet calls (no automatic toasts): the page shows its own messages.
import apiClient from "@/lib/api-client";
import { contractsApi } from "@/lib/api/contracts";
import { invoicesApi } from "@/lib/api/invoices";
import type { Booking, BookingUpdate, CancellationReason, EarlyEndReason } from "@/lib/types";

const quiet = { skipToast: true } as const;

export interface OverviewContract {
  id: number;
  contract_number: string;
  status: "draft" | "sent" | "signed" | "void";
  signed_by_client: boolean;
  client_signed_at: string | null;
  signed_at: string | null;
  handover_needed: boolean;
  handover_signed_at: string | null;
  share_link_active: boolean;
  has_pdf: boolean;
  /** Which version the client is signing (goes up when dates change after signing). */
  version?: number;
  /** Earlier versions the client signed, newest first. */
  versions?: OverviewContractVersion[];
  /** The version as it stands. */
  version_status?: ContractVersionStatus;
  /** Its signed original is kept (saved straight after signing). */
  has_original?: boolean;
  /** Signed before originals were kept: there is none. */
  signed_before_originals?: boolean;
}

export type ContractVersionStatus = "valid" | "awaiting_signature" | "expired" | "cancelled";

export interface OverviewContractVersion {
  version: number;
  pickup_at: string | null;
  return_at: string | null;
  total_amount: number | null;
  currency_code: string;
  client_signed_at: string | null;
  replaced_at: string;
  reason: string | null;
  /** "expired" (a newer version replaced it) or "cancelled". */
  status?: ContractVersionStatus;
  has_original?: boolean;
}

export interface OverviewInvoice {
  id: number;
  invoice_number: string;
  status: "draft" | "sent" | "partially_paid" | "paid" | "overdue" | "void";
  doc_type: string;
  invoice_kind: string;
  amount_due: number;
  amount_paid: number;
  balance: number;
  currency_code: string;
  due_date: string | null;
  paid_at: string | null;
  share_link_active: boolean;
  created_at: string | null;
}

export interface OverviewPayment {
  id: number;
  invoice_id: number;
  amount: number;
  currency_code: string;
  method: string;
  reference: string | null;
  status: "pending" | "completed" | "failed" | "void";
  paid_at: string | null;
  created_at: string | null;
  /** Reported by the client from their invoice link (not recorded by staff). */
  reported_by_client: boolean;
  /** Why the agency turned a reported payment down. */
  rejected_reason: string | null;
}

export type StartBlocker = "contract" | "handover" | "payment" | "client" | "vehicle";

export interface OverviewReadiness {
  contract_signed: boolean;
  handover_needed: boolean;
  handover_signed: boolean;
  payment_recorded: boolean;
  client_active: boolean;
  vehicle_available: boolean;
  blockers: StartBlocker[];
}

export interface OverviewEvent {
  id: number;
  action: string;
  label: string;
  target_type: string | null;
  actor_name: string | null;
  summary: Record<string, unknown> | null;
  created_at: string;
}

/** A receipt kept as its original (its first print): one payment's, or the paid
 * invoice's. Its status now: still valid, replaced (the bill changed after it was
 * paid) or cancelled (the payment or the invoice was voided). */
export interface OverviewReceipt {
  id: number;
  invoice_id: number;
  payment_id: number | null;
  kind: "payment" | "paid";
  receipt_no: string;
  amount: number;
  issued_at: string | null;
  status: "valid" | "replaced" | "cancelled";
}

/** Money paid back to the client, or ("kept") overpaid money the agency decided not to
 * refund. Its own record: the original payment is never changed. */
export interface OverviewRefund {
  id: number;
  booking_id: number | null;
  /** Missing from an older server (= "paid"). "kept": no money moved; method is empty. */
  kind?: "paid" | "kept";
  amount: number;
  currency_code: string;
  method: string | null;
  reference: string | null;
  reason: string | null;
  status: "completed" | "void";
  paid_at: string;
  recorded_by_name: string | null;
  void_reason: string | null;
  voided_at: string | null;
}

/** Worked out on the server from invoices, payments and refunds. balance < 0: the agency owes money back. */
export interface OverviewMoney {
  currency_code: string;
  charged: number;
  received: number;
  refunded: number;
  /** Overpaid money the agency decided to keep (no refund). Missing from an older server. */
  kept_no_refund?: number;
  balance: number;
  refund_owed: number;
  client_owes: number;
  /** What the booking itself costs (no deposit, no extra charges). Missing from an older server. */
  rent?: number;
  /** Deposit asked (its invoice) and paid. */
  deposit_asked?: number;
  deposit_paid?: number;
  /** Extra charges billed above what the deposit covered. */
  extras?: number;
  /** The booking without its deposit (the deposit is its own pot). */
  booking_charged?: number;
  booking_received?: number;
  deposit_received?: number;
  /** Original price + price change − discount = what it costs now. Missing from an older server. */
  original_price?: number;
  price_change?: number;
  discount?: number;
}

export type ChargeKind = "late_return" | "fuel" | "damage" | "cleaning" | "tolls" | "fine" | "other";

/** An extra charge added at (or after) check-in. */
export interface OverviewCharge {
  id: number;
  kind: ChargeKind;
  label: string;
  amount: number;
  note: string | null;
  status: "active" | "void";
  added_by_name: string | null;
  created_at: string;
  void_reason: string | null;
}

/** The trip's close-out: readings, deposit, extra charges. */
export interface OverviewCheckIn {
  deposit_amount: number;
  pickup_mileage: number | null;
  return_mileage: number | null;
  km_driven: number | null;
  checked_in_at: string | null;
  checked_in_by_name: string | null;
  note: string | null;
  charges: OverviewCharge[];
}

export interface ChargeInput {
  kind: ChargeKind;
  amount: number;
  note?: string;
}

/** What checking in would do (same numbers the save uses). */
export interface CheckInQuote {
  currency_code: string;
  pickup_mileage: number | null;
  return_mileage: number | null;
  km_driven: number | null;
  charges_total: number;
  deposit_asked: number;
  deposit_paid: number;
  deposit_used: number;
  deposit_back: number;
  extras_billed: number;
  client_owes: number;
  refund_owed: number;
  /** The trip is still running: checking in also returns the car. */
  returning: boolean;
  needs_early_reason: boolean;
}

export interface CheckInInput {
  return_mileage?: number;
  charges: ChargeInput[];
  note?: string;
  early_end_reason?: EarlyEndReason;
  /** A late car: when it really came back. Left out: now. */
  returned_at?: string;
}

export interface BookingOverview {
  contract: OverviewContract | null;
  invoices: OverviewInvoice[];
  payments: OverviewPayment[];
  /** Missing from an older server. */
  refunds?: OverviewRefund[];
  /** Missing from an older server. */
  receipts?: OverviewReceipt[];
  money?: OverviewMoney | null;
  readiness: OverviewReadiness;
  history: OverviewEvent[];
  /** Missing from an older server. */
  checkin?: OverviewCheckIn | null;
}

/** The server sends amounts as text ("0.00"); the edit window compares them as numbers. */
function editQuoteNumbers(quote: EditQuote): EditQuote {
  const numbers = <T extends object>(row: T) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)])) as T;
  return {
    ...quote,
    price_before: Number(quote.price_before),
    price_after: Number(quote.price_after),
    delta_amount: Number(quote.delta_amount),
    rate_choice: quote.rate_choice && numbers(quote.rate_choice),
    money: numbers(quote.money),
  };
}

const post = (path: string, body: unknown = {}) => apiClient.post<Booking>(path, body, quiet).then((r) => r.data);

export const bookingDetailApi = {
  booking: (id: number) => apiClient.get<Booking>(`/bookings/${id}`, quiet).then((r) => r.data),
  overview: (id: number) => apiClient.get<BookingOverview>(`/bookings/${id}/overview`, quiet).then((r) => r.data),

  confirm: (id: number) => post(`/bookings/${id}/confirm`),
  /** Start the trip. `pickupMileage` left out: the car's last reading is used. */
  start: (id: number, bypassHandover = false, pickupMileage?: number) =>
    post(`/bookings/${id}/activate`, { bypass_handover: bypassHandover, pickup_mileage: pickupMileage }),
  /** The trip was started by mistake: back to confirmed, car available again. */
  undoStart: (id: number) => post(`/bookings/${id}/undo-start`),
  complete: (id: number) => post(`/bookings/${id}/complete`),
  /** Cancel and settle the money. `fee` left out: the agency's rule decides.
   * `refund`: how much of any overpayment goes back (required when the client overpaid). */
  cancel: (id: number, reason: CancellationReason, fee?: number, note?: string, refund?: number) =>
    post(`/bookings/${id}/cancel`, { reason, fee, note, refund }),
  /** What cancelling would cost for each reason (same numbers the cancel uses). */
  cancelPreview: (id: number) =>
    apiClient.get<CancelPreview>(`/bookings/${id}/cancel-preview`, quiet).then((r) => r.data),
  /** What a date change would do (price, money, contract). Nothing is saved. */
  quoteChange: (id: number, change: DateChange) =>
    apiClient.post<ChangeQuote>(`/bookings/${id}/changes/quote`, change, quiet).then((r) => r.data),
  /** Save a date change. */
  applyChange: (id: number, change: DateChange & { note?: string; refund?: number }) =>
    apiClient.post<ChangeQuote>(`/bookings/${id}/changes`, change, quiet).then((r) => r.data),
  /** What an edit would do (price, money, contract). Nothing is saved. Send only what changed. */
  quoteEdit: (id: number, change: BookingUpdate) =>
    apiClient.post<EditQuote>(`/bookings/${id}/edit/quote`, change, quiet).then((r) => editQuoteNumbers(r.data)),
  /** Save an edit. The invoices and contract follow. */
  applyEdit: (id: number, change: BookingUpdate) =>
    apiClient.patch<Booking>(`/bookings/${id}`, change, quiet).then((r) => r.data),
  /** What checking the car in would do. Nothing is saved. */
  checkInQuote: (id: number, input: Omit<CheckInInput, "note" | "early_end_reason" | "returned_at">) =>
    apiClient.post<CheckInQuote>(`/bookings/${id}/check-in/quote`, input, quiet).then((r) => r.data),
  /** Return the car (if still out) and check it in: mileage, extra charges, deposit. */
  checkIn: (id: number, input: CheckInInput) =>
    apiClient.post<CheckInQuote>(`/bookings/${id}/check-in`, input, quiet).then((r) => r.data),
  /** Change the deposit asked (before check-in; never below what's paid). */
  setDeposit: (id: number, amount: number) =>
    apiClient.put(`/bookings/${id}/deposit`, { amount }, quiet).then((r) => r.data),
  /** A charge found after check-in. */
  addCharge: (id: number, input: ChargeInput) =>
    apiClient.post(`/bookings/${id}/charges`, input, quiet).then((r) => r.data),
  /** Remove a charge (owners and admins; reason required). */
  voidCharge: (id: number, chargeId: number, reason: string) =>
    apiClient.post(`/bookings/${id}/charges/${chargeId}/void`, { reason }, quiet).then((r) => r.data),
  archive: (id: number) => post(`/bookings/${id}/archive`),
  restore: (id: number) => post(`/bookings/${id}/restore`),

  /** Makes the contract, or refreshes one that isn't signed yet. */
  makeContract: (bookingId: number) =>
    apiClient.post(`/bookings/${bookingId}/generate-contract`, {}, { ...quiet, timeout: 60000 }).then((r) => r.data),
  contractLink: (contractId: number) => contractsApi.generateShareLink(contractId, quiet).then((r) => r.share_url),
  emailContract: (contractId: number) =>
    apiClient.post(`/contracts/${contractId}/send-to-client`, {}, quiet).then((r) => r.data),
  contractVersionPdf: (contractId: number, version: number) =>
    apiClient
      .get<Blob>(`/contracts/${contractId}/versions/${version}/pdf`, { ...quiet, responseType: "blob", timeout: 60000 })
      .then((r) => r.data),
  /** The original PDF the client signed, exactly as saved at signing. */
  contractOriginalPdf: (contractId: number, version: number) =>
    apiClient
      .get<Blob>(`/contracts/${contractId}/versions/${version}/original`, {
        ...quiet,
        responseType: "blob",
        timeout: 60000,
      })
      .then((r) => r.data),
  contractPdf: (contractId: number) =>
    apiClient
      .get<Blob>(`/contracts/${contractId}/pdf`, { ...quiet, responseType: "blob", timeout: 60000 })
      .then((r) => r.data),
  /** The invoice PDF (a receipt once it is paid in full). */
  invoicePdf: (invoiceId: number) =>
    apiClient
      .get<Blob>(`/invoices/${invoiceId}/pdf`, { ...quiet, responseType: "blob", timeout: 60000 })
      .then((r) => r.data),
  /** A receipt exactly as first printed and kept (not a new drawing). */
  receiptOriginalPdf: (invoiceId: number, receiptId: number) =>
    apiClient
      .get<Blob>(`/invoices/${invoiceId}/receipts/${receiptId}/original`, {
        ...quiet,
        responseType: "blob",
        timeout: 60000,
      })
      .then((r) => r.data),
  /** Receipt PDF for one received payment. */
  paymentReceipt: (paymentId: number) =>
    apiClient
      .get<Blob>(`/payments/${paymentId}/receipt`, { ...quiet, responseType: "blob", timeout: 60000 })
      .then((r) => r.data),
};

export const bookingInvoiceApi = {
  /** The client's payment link for an invoice (kept if the client already has one). */
  link: (invoiceId: number) => invoicesApi.generateShareLink(invoiceId, quiet).then((r) => r.share_url),
  /** Makes this booking's invoice for its total, due at the return date. */
  make: (booking: Booking) =>
    apiClient
      .post<{ id: number }>(
        "/invoices/",
        {
          booking_id: booking.id,
          amount_due: Number(booking.total_amount || 0),
          currency_code: booking.currency_code || "KES",
          due_date: booking.end_date || new Date().toISOString(),
        },
        quiet
      )
      .then((r) => r.data),
};

/** How money arrived, as staff record it. Values mirror the backend's PaymentMethod. */
export type StaffPaymentMethod = "mpesa" | "manual" | "bank" | "airtel_money" | "card";

export interface RecordPaymentInput {
  amount: number;
  method: StaffPaymentMethod;
  reference?: string;
  notes?: string;
  currency_code: string;
}

export const bookingPaymentApi = {
  /** Money staff saw arrive (cash, M-Pesa to the till, bank). Counts at once. */
  record: (invoiceId: number, input: RecordPaymentInput) =>
    apiClient.post(`/invoices/${invoiceId}/record-payment`, input, quiet).then((r) => r.data),
  /** A payment the client reported: it arrived, so count it. */
  confirm: (paymentId: number) => apiClient.post(`/payments/${paymentId}/confirm`, {}, quiet).then((r) => r.data),
  /** A payment the client reported that never arrived. The client can report again. */
  reject: (paymentId: number, reason: string) =>
    apiClient.post(`/payments/${paymentId}/reject`, { reason }, quiet).then((r) => r.data),
};

export interface RecordRefundInput {
  amount: number;
  method: StaffPaymentMethod;
  reference?: string;
  reason?: string;
}

/** A booking where money is owed back to the client (the "Refunds" to-do). */
export interface OwedRefund {
  booking_id: number;
  booking_number: string | null;
  client_id: number | null;
  client_name: string | null;
  currency_code: string;
  amount: number;
}

export const refundApi = {
  /** Money paid back to the client. Owners and admins only; never more than is owed. */
  record: (bookingId: number, input: RecordRefundInput) =>
    apiClient.post<OverviewRefund>(`/refunds/bookings/${bookingId}`, input, quiet).then((r) => r.data),
  /** Keep some or all of what is owed back (agreed with the client). Owners and admins only. */
  keep: (bookingId: number, input: { amount: number; reason: string }) =>
    apiClient.post<OverviewRefund>(`/refunds/bookings/${bookingId}/keep`, input, quiet).then((r) => r.data),
  /** Undo a refund recorded by mistake. It stays on record, marked undone. */
  void: (refundId: number, reason: string) =>
    apiClient.post<OverviewRefund>(`/refunds/${refundId}/void`, { reason }, quiet).then((r) => r.data),
  owed: () => apiClient.get<OwedRefund[]>("/refunds/owed", quiet).then((r) => r.data),
};

export interface CancelOption {
  reason: CancellationReason;
  fee: number;
  /** The agency's rule in plain words, e.g. "Cancelled 10 hours before pickup, inside the 24-hour window…". */
  rule: string;
}

export interface CancellationRules {
  free_hours: number;
  late_fee_days: number;
  no_show_percent: number;
}

export interface CancelPreview {
  currency_code: string;
  /** What the booking costs now. The fee can be anything from 0 to this. */
  charged: number;
  /** Money the client paid that the agency still holds. */
  kept: number;
  /** Of that, already decided as kept (no refund). Missing from an older server. */
  kept_no_refund?: number;
  pickup_at: string;
  hours_before_pickup: number;
  rules: CancellationRules;
  options: CancelOption[];
  has_contract: boolean;
  contract_signed: boolean;
  open_invoices: number;
  /** The pots: paid on the booking, paid on the deposit (voided on cancel, so it
   *  all goes back), and already refunded or kept. Missing from an older server. */
  booking_received?: number;
  deposit_received?: number;
  settled_back?: number;
  /** Payments the client reported that nobody has checked yet. While any wait, the
   *  booking can't be cancelled. Missing from an older server. */
  waiting_reports?: number;
  waiting_amount?: number;
}

export const cancellationRulesApi = {
  get: () => apiClient.get<CancellationRules>("/cancellation-rules", quiet).then((r) => r.data),
  save: (rules: CancellationRules) =>
    apiClient.put<CancellationRules>("/cancellation-rules", rules, quiet).then((r) => r.data),
};

/** A new pickup and/or return (ISO). Left out = unchanged. */
export interface DateChange {
  new_pickup_at?: string;
  new_return_at?: string;
}

export interface EditQuote {
  changed: string[];
  /** What the client is charged for the booking, after any discount. */
  price_before: number;
  price_after: number;
  delta_amount: number;
  days_before: number | null;
  days_after: number | null;
  currency_code: string;
  /** Another car or driver with another rate: keep the agreed price, or take the new rate. */
  rate_choice: { agreed_rate: number; new_rate: number; agreed_total: number; new_total: number } | null;
  money: {
    kept: number;
    charged_before: number;
    charged_after: number;
    /** The most that can go back because the price dropped. The agency chooses how much (refund). */
    overpaid: number;
    refund_owed: number;
    client_owes: number;
  };
  /** "resign": signed version kept, client signs again · "updates": unsigned · "kept": stays as signed */
  contract: "resign" | "updates" | "kept" | null;
}

export interface ChangeQuote {
  kind: "extend" | "reduce" | "reschedule";
  current: { pickup_at: string; scheduled_return_at: string; billable_days: number | null; total: number };
  new: { pickup_at: string; scheduled_return_at: string; billable_days: number | null; total: number };
  delta_days: number;
  delta_amount: number;
  direction: "charge" | "credit" | "none";
  new_total: number;
  currency_code: string;
  money?: {
    kept: number;
    charged_before: number;
    charged_after: number;
    /** The most that can go back to the client. The agency chooses how much (refund). */
    overpaid?: number;
    refund_owed: number;
    client_owes: number;
  } | null;
  /** "resign": signed version kept, client signs again · "updates": unsigned, just shows new dates */
  contract?: "resign" | "updates" | null;
}
