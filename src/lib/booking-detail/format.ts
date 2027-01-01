// src/lib/booking-detail/format.ts
// Dates, trip length and service names as the booking page shows them.
import { format, formatDistanceStrict } from "date-fns";
import { getClientDisplayName } from "@/lib/client-name";
import type { Booking } from "@/lib/types";

const SERVICE: Record<string, string> = {
  selfdrive: "Self drive",
  airport_transfer: "Airport transfer",
  wedding: "Wedding",
  pro_driver: "With a driver",
  chauffeur_hourly: "Chauffeur by the hour",
  corporate: "Corporate",
  city_excursion: "City excursion",
  chauffeur_taxi: "Taxi",
};

export const serviceLabel = (type?: string | null) => (type ? (SERVICE[type] ?? "Rental") : "Rental");

/** When the trip starts and is due back (exact times when known). */
export const pickupAt = (b: Booking) => b.pickup_at ?? b.start_date;
export const returnAt = (b: Booking) => b.scheduled_return_at ?? b.end_date;

/** "Wed 24 Dec, 10:00" this year, "Wed 24 Dec 2027, 10:00" otherwise. */
export function dateTime(iso: string | null | undefined): string {
  if (!iso) return "Not set";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not set";
  return format(d, d.getFullYear() === new Date().getFullYear() ? "EEE d MMM, HH:mm" : "EEE d MMM yyyy, HH:mm");
}

/** "2027-07-15T10:00" in the device's time, for date/time inputs. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Days charged; falls back to calendar days. */
export function tripDays(b: Booking): number {
  if (b.billable_days) return b.billable_days;
  const ms = new Date(returnAt(b)).getTime() - new Date(pickupAt(b)).getTime();
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

export const dayCount = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

/** "in 3 days" / "2 hours ago" relative to now. */
export const fromNow = (iso: string) => formatDistanceStrict(new Date(iso), new Date(), { addSuffix: true });

export function clientName(b: Booking): string {
  return getClientDisplayName(b.client?.full_name || b.client_name || "") || "Client";
}

export function carName(b: Booking): string {
  const v = b.vehicle;
  return v ? `${v.make} ${v.model}` : b.vehicle_name || "Car";
}
