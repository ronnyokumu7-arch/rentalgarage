// src/lib/bookings/onTime.ts
// Late cars and missed pickups. Trips start and end only when staff say so, so a
// trip past its return stays running and shows as "Late" everywhere.
import { Clock, HourglassMedium } from "@phosphor-icons/react/ssr";
import { BOOKING_STATUS, statusOf, type StatusInfo } from "@/lib/status";
import type { Booking, Vehicle } from "@/lib/types";

type Timed = Pick<Booking, "status"> &
  Partial<Pick<Booking, "is_archived" | "pickup_at" | "start_date" | "scheduled_return_at" | "end_date">>;

const passed = (iso: string | null | undefined, now: number) => {
  const at = iso ? new Date(iso).getTime() : NaN;
  return at < now;
};

/** The car should be back and nobody has returned it. */
export const isLate = (b: Timed, now = Date.now()) =>
  b.status === "active" && !b.is_archived && passed(b.scheduled_return_at ?? b.end_date, now);

/** The pickup time passed and nobody started the trip (a confirmed booking: it still holds its car). */
export const pickupMissed = (b: Timed, now = Date.now()) =>
  b.status === "confirmed" && !b.is_archived && passed(b.pickup_at ?? b.start_date, now);

/** Never confirmed and its pickup passed: it no longer holds its car (user decision 2027-01-01).
 *  It waits under "Unconfirmed" until its original end date, then cancels itself as expired. */
export const isUnconfirmed = (b: Timed, now = Date.now()) =>
  b.status === "pending" && !b.is_archived && passed(b.pickup_at ?? b.start_date, now);

const UNCONFIRMED: StatusInfo = {
  label: "Unconfirmed",
  tone: "warning",
  icon: HourglassMedium,
  hint: "The pickup passed before it was confirmed, so the car is free for other bookings",
};

const LATE: StatusInfo = {
  label: "Late",
  tone: "danger",
  icon: Clock,
  hint: "The car should be back. Extend the trip or return the car",
};

/** The booking's status as staff see it: "Late" while the car is overdue. */
export const bookingStatus = (b: Timed): StatusInfo =>
  isLate(b) ? LATE : isUnconfirmed(b) ? UNCONFIRMED : statusOf(BOOKING_STATUS, b.status);

/** Cars that can be picked for a booking. One on a trip can be booked for later: the server checks the dates. */
export const canBeBooked = (v: Pick<Vehicle, "status" | "is_archived">) =>
  !v.is_archived && (v.status === "available" || v.status === "rented");
