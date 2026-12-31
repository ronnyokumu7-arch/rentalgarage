// src/components/bookings/booking_list/mobile/helpers.ts
import type { Booking } from "@/lib/types";
import type { BookingPaymentPill, PaymentSnapshot } from "./types";

/** The server's word for where the payment stands (booking.money.state). */
const STATE_PILL: Record<NonNullable<Booking["money"]>["state"], BookingPaymentPill> = {
  paid: { label: "Paid", tone: "success", isPaid: true, isPartial: false },
  partly_paid: { label: "Partly paid", tone: "warning", isPaid: false, isPartial: true },
  unpaid: { label: "Unpaid", tone: "warning", isPaid: false, isPartial: false },
  refund_owed: { label: "Refund owed", tone: "warning", isPaid: true, isPartial: false },
  nothing_due: { label: "Nothing due", tone: "neutral", isPaid: true, isPartial: false },
};

export const getWhatsAppNumber = (rawPhone?: string | null): string | null => {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`;
  return digits;
};

export const buildPaymentPill = (
  booking: Pick<Booking, "money" | "total_amount">,
  snapshot?: PaymentSnapshot
): BookingPaymentPill => {
  // The server's sums: discounts, the deposit and refunds counted as on the booking page.
  if (booking.money) return STATE_PILL[booking.money.state] ?? STATE_PILL.unpaid;
  // An older server: the invoices this page loaded, against the booking's price.
  const total = Number(booking.total_amount || 0);
  const paid = snapshot?.amount_paid || 0;

  if (total > 0 && paid >= total) {
    return {
      label: "Paid",
      tone: "success",
      isPaid: true,
      isPartial: false,
    };
  }
  if (paid > 0) {
    return {
      label: "Partly paid",
      tone: "warning",
      isPaid: false,
      isPartial: true,
    };
  }
  return {
    label: "Unpaid",
    tone: "warning",
    isPaid: false,
    isPartial: false,
  };
};

/** Formats a phone number for display next to the phone icon in the pill. */
export const formatPhoneDisplay = (raw?: string | null): string => {
  if (!raw) return "";
  const trimmed = raw.trim();
  return trimmed;
};
