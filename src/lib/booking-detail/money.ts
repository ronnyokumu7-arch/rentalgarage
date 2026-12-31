// src/lib/booking-detail/money.ts
// One plain money story per booking: "Client owes", "You owe the client" or "All settled".
import type { BookingOverview, OverviewInvoice, StaffPaymentMethod } from "@/lib/api/bookingDetail";
import type { Booking } from "@/lib/types";

export type MoneyState = "owes" | "refund" | "settled";

export interface BookingMoney {
  currency: string;
  /** What the client is charged: the booking's invoices, or its total before any invoice exists. */
  charged: number;
  /** Money confirmed as received (before anything was paid back). */
  received: number;
  /** Money paid back to the client. */
  refunded: number;
  /** Overpaid money the agency decided to keep (no refund). */
  keptNoRefund: number;
  /** Money owed back to the client (0 unless they paid more than the booking costs now). */
  refundOwed: number;
  /** What the client still owes. Can be above 0 while money is also owed back:
   *  the deposit is its own pot, overpaid rent never pays it. */
  clientOwes: number;
  /** The booking without its deposit: what it costs and what came in on it. */
  bookingCharged?: number;
  bookingReceived?: number;
  /** Payments the client reported that nobody has checked yet. */
  waiting: number;
  waitingCount: number;
  /** charged + keptNoRefund − (received − refunded); below zero means money is owed back to the client. */
  balance: number;
  state: MoneyState;
  invoiced: boolean;
  /** The invoice the client pays through (the newest open one, else the newest). */
  mainInvoice: OverviewInvoice | null;
  /** What the booking itself costs (no deposit, no extra charges). */
  rent: number;
  /** The price at the daily rate on file, before any change (null from an older server). */
  originalPrice: number | null;
  /** What an agreed total added (or took off without a recorded discount). */
  priceChange: number;
  discount: number;
  /** Deposit asked and paid (held for the client until check-in). */
  depositAsked: number;
  depositPaid: number;
  /** Extra charges billed above what the deposit covered. */
  extras: number;
  /** Invoices with money still to pay, rent first: what a payment can go against. */
  openInvoices: OverviewInvoice[];
}

/** Invoices that aren't the booking's price. */
const NOT_RENT = ["deposit", "extras"];
export const isRentInvoice = (inv: OverviewInvoice) => !NOT_RENT.includes(inv.invoice_kind);

/** What an invoice is for, in plain words. */
export function invoicePurpose(inv: OverviewInvoice): string {
  switch (inv.invoice_kind) {
    case "deposit":
      return "Deposit";
    case "extras":
      return "Extra charges";
    case "extension":
      return "Extra days";
    case "cancellation":
      return "Cancellation fee";
    default:
      return "Rent";
  }
}

/** Real invoices for this booking (not quotations, not void ones). */
export const countedInvoices = (overview: BookingOverview) =>
  overview.invoices.filter((inv) => inv.doc_type === "invoice" && inv.status !== "void");

/** What a list shows as the booking's price: what its invoices charge after any
 *  discount (no deposit), else its own total (an older server sends no money). */
export const listPrice = (booking: Pick<Booking, "money" | "total_amount">): number =>
  booking.money ? Number(booking.money.charged) : Number(booking.total_amount || 0);

const OPEN: OverviewInvoice["status"][] = ["draft", "sent", "partially_paid", "overdue"];

export function bookingMoney(booking: Booking, overview: BookingOverview | null): BookingMoney {
  const currency = booking.currency_code || "KES";
  const invoices = overview ? countedInvoices(overview) : [];
  const invoiced = invoices.length > 0;
  // The server's figures count everything (refunds, money on voided invoices); the
  // local sum is only a fallback for an older server.
  const server = overview?.money ?? null;
  const charged = server
    ? server.charged
    : invoiced
      ? invoices.reduce((sum, inv) => sum + inv.amount_due, 0)
      : Number(booking.total_amount || 0);
  const received = server ? server.received : invoices.reduce((sum, inv) => sum + inv.amount_paid, 0);
  const refunded = server?.refunded ?? 0;
  const keptNoRefund = server?.kept_no_refund ?? 0;
  const pending = (overview?.payments ?? []).filter((p) => p.status === "pending");
  const waiting = pending.reduce((sum, p) => sum + p.amount, 0);
  const balance = server ? server.balance : Math.round((charged - received) * 100) / 100;
  const refundOwed = server ? server.refund_owed : Math.max(0, -balance);
  const clientOwes = server ? server.client_owes : Math.max(0, balance);
  // Owing back comes first: the agency has to act on it.
  const state: MoneyState = refundOwed > 0 ? "refund" : clientOwes > 0 ? "owes" : "settled";
  const newestFirst = [...invoices].reverse();
  const open = newestFirst.filter((inv) => OPEN.includes(inv.status) && inv.amount_due > inv.amount_paid);
  // Rent first, then extra charges, then the deposit (its line shows on the rent page too).
  const rank = (inv: OverviewInvoice) => (inv.invoice_kind === "deposit" ? 2 : inv.invoice_kind === "extras" ? 1 : 0);
  const openInvoices = [...open].sort((a, b) => rank(a) - rank(b));
  const mainInvoice = openInvoices[0] ?? newestFirst.find(isRentInvoice) ?? newestFirst[0] ?? null;
  return {
    currency,
    charged,
    received,
    refunded,
    keptNoRefund,
    refundOwed,
    clientOwes,
    bookingCharged: server?.booking_charged,
    bookingReceived: server?.booking_received,
    waiting,
    waitingCount: pending.length,
    balance,
    state,
    invoiced,
    mainInvoice,
    rent: server?.rent ?? charged,
    originalPrice: server?.original_price ?? null,
    priceChange: server?.price_change ?? 0,
    discount: server?.discount ?? 0,
    depositAsked: server?.deposit_asked ?? 0,
    depositPaid: server?.deposit_paid ?? 0,
    extras: server?.extras ?? 0,
    openInvoices,
  };
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  mpesa: "M-Pesa",
  airtel_money: "Airtel Money",
  card: "Card",
  paypal: "PayPal",
  bank: "Bank transfer",
  manual: "Cash",
};

/** The ways staff record money, and whether a transaction code is needed. */
export const STAFF_PAYMENT_METHODS: { value: StaffPaymentMethod; label: string; needsReference: boolean }[] = [
  { value: "mpesa", label: "M-Pesa", needsReference: true },
  { value: "manual", label: "Cash", needsReference: false },
  { value: "bank", label: "Bank transfer", needsReference: true },
  { value: "airtel_money", label: "Airtel Money", needsReference: true },
  { value: "card", label: "Card", needsReference: false },
];
