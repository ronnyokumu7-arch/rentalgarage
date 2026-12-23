// src/components/bookings/booking_list/mobile/helpers.ts
import type { BookingPaymentPill, PaymentSnapshot } from "./types";

export const getWhatsAppNumber = (rawPhone?: string | null): string | null => {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`;
  return digits;
};

export const buildPaymentPill = (total: number, snapshot?: PaymentSnapshot): BookingPaymentPill => {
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
