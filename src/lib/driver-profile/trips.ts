// src/lib/driver-profile/trips.ts
// A driver's trip numbers from their bookings.
import type { DriverTrip } from "@/lib/api/driverProfile";

const DAY_MS = 24 * 60 * 60 * 1000;

export function tripDays(t: DriverTrip): number {
  if (t.billable_days) return t.billable_days;
  const ms = new Date(t.end_date).getTime() - new Date(t.start_date).getTime();
  return ms > 0 ? Math.ceil(ms / DAY_MS) : 0;
}

export interface DriverTripNumbers {
  completed: number;
  daysDriven: number;
  thisMonth: number;
  current: DriverTrip | null;
  next: DriverTrip | null;
}

export function driverTripNumbers(trips: DriverTrip[], now = new Date()): DriverTripNumbers {
  const real = trips.filter((t) => t.status !== "cancelled");
  const completed = real.filter((t) => t.status === "completed");
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const upcoming = real
    .filter((t) => (t.status === "pending" || t.status === "confirmed") && new Date(t.start_date) >= now)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  return {
    completed: completed.length,
    daysDriven: completed.reduce((sum, t) => sum + tripDays(t), 0),
    thisMonth: real.filter((t) => new Date(t.start_date) >= monthStart && new Date(t.start_date) <= now).length,
    current: real.find((t) => t.status === "active") ?? null,
    next: upcoming[0] ?? null,
  };
}

export const SERVICE_LABEL: Record<string, string> = {
  selfdrive: "Self drive",
  self_drive: "Self drive",
  chauffeur: "Chauffeur",
  airport: "Airport transfer",
  airport_transfer: "Airport transfer",
};
