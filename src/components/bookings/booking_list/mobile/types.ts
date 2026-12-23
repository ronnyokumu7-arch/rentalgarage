// src/components/bookings/booking_list/mobile/types.ts
import type { Booking, Client, Vehicle } from "@/lib/types";
import type { StatusTone } from "@/lib/status";

export interface PaymentSnapshot {
  amount_paid: number;
  amount_due: number;
  status: string;
}

export interface BookingPaymentPill {
  label: string;
  tone: StatusTone;
  isPaid: boolean;
  isPartial: boolean;
}

export interface BookingRowData {
  booking: Booking;
  client?: Client;
  vehicle?: Vehicle;
  paymentPill: BookingPaymentPill;
}
