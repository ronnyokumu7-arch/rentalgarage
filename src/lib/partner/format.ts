// src/lib/partner/format.ts
// Words and numbers for the partner portal, written for car owners.
import type { StatusTone } from "@/lib/status";
import type {
  CarState,
  InsuranceStatus,
  PortalTripStatus,
  ServiceStatus,
  TimeOffStatus,
  CarOfferStatus,
} from "@/lib/partner/types";

export {
  money,
  formatDay,
  formatDateTime,
  addDays,
  paydayText,
  dayRange,
  todayInNairobi,
  TIME_OFF_KIND,
} from "@/lib/agency-partners/format";

const DAY_MS = 86_400_000;
const SHORT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const SHORT_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** "Good morning" / "Good afternoon" / "Good evening", by the viewer's clock. */
export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** Calendar date (YYYY-MM-DD) → local midnight. */
function dayToDate(day: string): Date {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const shortDay = (iso: string) => SHORT.format(new Date(iso));
export const shortDateTime = (iso: string) => SHORT_TIME.format(new Date(iso));

/** How far into a payout cycle today is: day 11 of 31. `end` is the payday (not included). */
export function cycleProgress(start: string, end: string, now: Date = new Date()) {
  const s = dayToDate(start).getTime();
  const total = Math.max(1, Math.round((dayToDate(end).getTime() - s) / DAY_MS));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = Math.min(total, Math.max(1, Math.floor((today - s) / DAY_MS) + 1));
  return { day, total, percent: Math.round((day / total) * 100) };
}

/** "back today", "back tomorrow", "back in 3 days", "overdue". */
export function dueBackText(due: string | null, now: Date = new Date()): string | null {
  if (!due) return null;
  const d = new Date(due);
  const days = Math.round(
    (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      DAY_MS
  );
  if (d.getTime() < now.getTime()) return "due back now";
  if (days === 0) return "back today";
  if (days === 1) return "back tomorrow";
  return `back in ${days} days`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const CAR_STATE: Record<CarState, { label: string; tone: StatusTone; line: string }> = {
  on_trip: { label: "On a trip", tone: "success", line: "Out with a client" },
  available: { label: "Available", tone: "info", line: "Ready for the next client" },
  in_service: { label: "In service", tone: "warning", line: "Being serviced or repaired" },
  not_ready: { label: "Getting ready", tone: "neutral", line: "Being prepared by your agency" },
  retired: { label: "Retired", tone: "neutral", line: "No longer rented out" },
};

export const TRIP_STATUS: Record<PortalTripStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Running", tone: "success" },
  completed: { label: "Completed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export const SERVICE_STATUS: Record<ServiceStatus, { label: string; tone: StatusTone; line: string }> = {
  due: { label: "Service due", tone: "danger", line: "It has reached its service mileage." },
  soon: { label: "Service soon", tone: "warning", line: "Less than 1,000 km to its next service." },
  ok: { label: "On track", tone: "success", line: "Plenty of distance before its next service." },
  unknown: { label: "Not set", tone: "neutral", line: "Your agency hasn't set the next service yet." },
};

export const INSURANCE_STATUS: Record<InsuranceStatus, { label: string; tone: StatusTone; line: string }> = {
  missing: { label: "Missing", tone: "danger", line: "Add the policy number and expiry date." },
  expired: { label: "Expired", tone: "danger", line: "The car can't be rented until the insurance is renewed." },
  expiring: { label: "Expiring soon", tone: "warning", line: "It expires within 30 days. Renew it in time." },
  ok: { label: "Valid", tone: "success", line: "The insurance is up to date." },
};

/** "12,400 km" */
export const km = (n: number) => `${new Intl.NumberFormat("en-KE").format(n)} km`;

/** Time-off wording for the car's owner. */
export const TIME_OFF_STATUS: Record<TimeOffStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "Waiting for agency", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  declined: { label: "Declined", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** The owner's view of a car they offered: a label and what happens next. */
export const CAR_OFFER_STATUS: Record<CarOfferStatus, { label: string; tone: StatusTone; line: string }> = {
  draft: { label: "Not sent yet", tone: "neutral", line: "Finish the details, then send it to your agency." },
  submitted: { label: "With your agency", tone: "warning", line: "Your agency is reviewing it. We'll let you know." },
  changes_requested: {
    label: "Changes needed",
    tone: "info",
    line: "Your agency asked for a few changes. Fix them and send it again.",
  },
  approved: {
    label: "Accepted",
    tone: "success",
    line: "Your agency accepted it. It starts earning once it's ready for clients.",
  },
  declined: { label: "Not accepted", tone: "neutral", line: "Your agency didn't accept this car." },
  withdrawn: { label: "Withdrawn", tone: "neutral", line: "You withdrew this car." },
};
