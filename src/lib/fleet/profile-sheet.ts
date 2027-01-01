// src/lib/fleet/profile-sheet.ts
// The worked-out parts of a car's profile sheet on the phone Fleet page:
// how far into its trip it is, what its insurance says, and what needs a look.
// The limits (30 days, 500 km) are the same ones the car's full page uses.
import type { Booking, Vehicle } from "@/lib/types";
import type { StatusTone } from "@/lib/status";
import { daysUntil, INSURANCE_WARNING_DAYS, SERVICE_DUE_KM } from "@/lib/vehicle-profile/readiness";
import { km } from "@/lib/km";

const DAY_MS = 86_400_000;

/** Whole shillings with thousands commas, no currency: "7,500". */
export const shillings = (amount: number | string | null | undefined): string =>
  Math.round(Number(amount) || 0).toLocaleString("en-KE", { maximumFractionDigits: 0 });

/** A rate or deposit that was set (zero and empty mean "not set"). */
export const isSet = (amount: number | string | null | undefined): boolean => Number(amount) > 0;

export interface TripProgress {
  /** 1-based day of the trip, never past the last day. */
  day: number;
  days: number;
  /** Whole days until it's due back (0 on the last day or when late). */
  daysLeft: number;
  /** 0–100, how much of the trip has gone. */
  percent: number;
  late: boolean;
}

export function tripProgress(b: Booking, now = new Date()): TripProgress {
  const start = new Date(b.pickup_at ?? b.start_date).getTime();
  const end = new Date(b.scheduled_return_at ?? b.end_date).getTime();
  const span = Math.max(end - start, 1);
  const days = Math.max(1, Math.ceil(span / DAY_MS));
  const gone = now.getTime() - start;
  return {
    day: Math.min(days, Math.max(1, Math.floor(gone / DAY_MS) + 1)),
    days,
    daysLeft: Math.max(0, Math.ceil((end - now.getTime()) / DAY_MS)),
    percent: Math.round(Math.min(100, Math.max(0, (gone / span) * 100))),
    late: now.getTime() > end,
  };
}

export interface InsuranceState {
  label: string;
  tone: StatusTone;
}

export function insuranceState(v: Vehicle): InsuranceState {
  const days = daysUntil(v.insurance_expiry);
  if (days === null) return { label: "No date", tone: "neutral" };
  if (days < 0) return { label: "Expired", tone: "danger" };
  if (days <= INSURANCE_WARNING_DAYS) return { label: `Ends in ${days} day${days === 1 ? "" : "s"}`, tone: "warning" };
  return { label: "Valid", tone: "success" };
}

/** km left to the next service, or null when no service is set. */
export const kmToService = (v: Vehicle): number | null =>
  v.next_service_km === null ? null : v.next_service_km - v.current_mileage;

/** Short warnings for the top of the sheet, most urgent first (at most two). */
export function attentionNotes(v: Vehicle): string[] {
  if (v.is_archived || v.status === "retired") return [];
  const notes: { rank: number; text: string }[] = [];
  const days = daysUntil(v.insurance_expiry);
  const left = kmToService(v);
  if (days !== null && days < 0) notes.push({ rank: 0, text: "Insurance has expired. Renew it before the next trip." });
  if (left !== null && left <= 0) notes.push({ rank: 1, text: `Service overdue by ${km(-left)}.` });
  if (days !== null && days >= 0 && days <= INSURANCE_WARNING_DAYS)
    notes.push({ rank: 2, text: `Insurance ends in ${days} day${days === 1 ? "" : "s"}.` });
  if (left !== null && left > 0 && left <= SERVICE_DUE_KM)
    notes.push({ rank: 3, text: `Service due in ${km(left)}. Book it in before the next long trip.` });
  if (v.mileage_due) notes.push({ rank: 4, text: "The mileage needs updating." });
  return notes
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 2)
    .map((n) => n.text);
}
