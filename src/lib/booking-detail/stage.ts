// src/lib/booking-detail/stage.ts
// Where a booking is on its way from "booked" to "closed", for the stage bar.
import type { BookingOverview } from "@/lib/api/bookingDetail";
import type { BookingMoney } from "@/lib/booking-detail/money";
import type { Booking } from "@/lib/types";

export type StageKey = "booked" | "confirmed" | "contract" | "paid" | "trip" | "returned" | "closed";

export interface Stage {
  key: StageKey;
  label: string;
  done: boolean;
}

/** The car still waits for its return mileage (backend `mileage_due`). */
export const mileageDue = (booking: Booking) =>
  Boolean((booking.vehicle as { mileage_due?: boolean } | null | undefined)?.mileage_due);

export function bookingStages(booking: Booking, overview: BookingOverview | null, money: BookingMoney): Stage[] {
  const { status } = booking;
  const started = status === "active" || status === "completed";
  const r = overview?.readiness;
  return [
    { key: "booked", label: "Booked", done: true },
    { key: "confirmed", label: "Confirmed", done: status === "confirmed" || started },
    { key: "contract", label: "Contract signed", done: Boolean(r?.contract_signed) },
    { key: "paid", label: "Money in", done: Boolean(r?.payment_recorded) },
    { key: "trip", label: "On trip", done: started },
    { key: "returned", label: "Returned", done: status === "completed" },
    {
      key: "closed",
      label: "Closed",
      // Back, checked in (mileage, charges, deposit) and nothing owed either way.
      done: status === "completed" && Boolean(booking.checked_in_at) && money.state === "settled",
    },
  ];
}
