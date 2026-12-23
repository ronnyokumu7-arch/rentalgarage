// src/lib/vehicle-profile/trips.ts
// Numbers and a 30-day view worked out from the car's bookings.
import type { Booking } from "@/lib/types";

const DAY_MS = 86_400_000;
const HELD = new Set(["confirmed", "active", "completed"]);

export const bookingAmount = (b: Booking): number =>
  Number(b.total_amount ?? b.total_price ?? b.computed_total ?? 0) || 0;

const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const end = (b: Booking) => new Date(b.actual_return_at ?? b.end_date);

/** Whole days of [from, to) covered by the booking. */
function overlapDays(b: Booking, from: Date, to: Date): number {
  const s = Math.max(new Date(b.start_date).getTime(), from.getTime());
  const e = Math.min(end(b).getTime(), to.getTime());
  return e > s ? Math.ceil((e - s) / DAY_MS) : 0;
}

export interface TripNumbers {
  bookedThisMonth: number;
  daysOnHire30: number;
  completedTrips: number;
  nextBooking: Booking | null;
  currentTrip: Booking | null;
}

export function tripNumbers(bookings: Booking[], now = new Date()): TripNumbers {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const held = bookings.filter((b) => HELD.has(b.status));
  const upcoming = bookings
    .filter((b) => (b.status === "confirmed" || b.status === "pending") && new Date(b.start_date) > now)
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
  const days = held.reduce((sum, b) => sum + overlapDays(b, new Date(now.getTime() - 30 * DAY_MS), now), 0);
  return {
    bookedThisMonth: held
      .filter((b) => new Date(b.start_date) >= monthStart && new Date(b.start_date) < monthEnd)
      .reduce((sum, b) => sum + bookingAmount(b), 0),
    daysOnHire30: Math.min(30, days),
    completedTrips: bookings.filter((b) => b.status === "completed").length,
    nextBooking: upcoming[0] ?? null,
    currentTrip: bookings.find((b) => b.status === "active") ?? null,
  };
}

export type DayState = "free" | "booked" | "pending";
export interface AvailabilityDay {
  date: Date;
  state: DayState;
  booking: Booking | null;
}

/** The next `count` days, starting today: free, booked, or held by a pending booking. */
export function availability(bookings: Booking[], count = 30, now = new Date()): AvailabilityDay[] {
  const live = bookings.filter((b) => b.status === "active" || b.status === "confirmed" || b.status === "pending");
  const today = startOf(now);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const next = new Date(date.getTime() + DAY_MS);
    const booking = live.find((b) => overlapDays(b, date, next) > 0) ?? null;
    const state: DayState = !booking ? "free" : booking.status === "pending" ? "pending" : "booked";
    return { date, state, booking };
  });
}

export function recentTrips(bookings: Booking[], limit = 6): Booking[] {
  return [...bookings]
    .filter((b) => b.status !== "cancelled")
    .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())
    .slice(0, limit);
}
