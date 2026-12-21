// src/lib/partner/format.ts
// Words and numbers for the partner portal, written for car owners.
import type { BadgeVariant } from "@/components/ui/Badge";
import type { CarState, InsuranceStatus, PortalTripStatus, ServiceStatus, TimeOffStatus, CarOfferStatus } from "@/lib/partner/types";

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
const SHORT_TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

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
      DAY_MS,
  );
  if (d.getTime() < now.getTime()) return "due back now";
  if (days === 0) return "back today";
  if (days === 1) return "back tomorrow";
  return `back in ${days} days`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const CAR_STATE: Record<CarState, { label: string; variant: BadgeVariant; line: string }> = {
  on_trip: { label: "On a trip", variant: "success", line: "Out with a client" },
  available: { label: "Available", variant: "info", line: "Ready for the next client" },
  in_service: { label: "In service", variant: "warning", line: "Being serviced or repaired" },
  not_ready: { label: "Getting ready", variant: "neutral", line: "Being prepared by your agency" },
  retired: { label: "Retired", variant: "neutral", line: "No longer rented out" },
};

export const TRIP_STATUS: Record<PortalTripStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: "Running", variant: "success" },
  completed: { label: "Completed", variant: "neutral" },
  cancelled: { label: "Cancelled", variant: "danger" },
};

export const SERVICE_STATUS: Record<ServiceStatus, { label: string; variant: BadgeVariant; line: string }> = {
  due: { label: "Service due", variant: "danger", line: "It has reached its service mileage." },
  soon: { label: "Service soon", variant: "warning", line: "Less than 1,000 km to its next service." },
  ok: { label: "On track", variant: "success", line: "Plenty of distance before its next service." },
  unknown: { label: "Not set", variant: "neutral", line: "Your agency hasn't set the next service yet." },
};

export const INSURANCE_STATUS: Record<InsuranceStatus, { label: string; variant: BadgeVariant; line: string }> = {
  missing: { label: "Missing", variant: "danger", line: "Add the policy number and expiry date." },
  expired: { label: "Expired", variant: "danger", line: "The car can't be rented until the insurance is renewed." },
  expiring: { label: "Expiring soon", variant: "warning", line: "It expires within 30 days. Renew it in time." },
  ok: { label: "Valid", variant: "success", line: "The insurance is up to date." },
};

/** "12,400 km" */
export const km = (n: number) => `${new Intl.NumberFormat("en-KE").format(n)} km`;

/** Time-off wording for the car's owner. */
export const TIME_OFF_STATUS: Record<TimeOffStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: "Waiting for agency", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  declined: { label: "Declined", variant: "neutral" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

/** The owner's view of a car they offered: a label and what happens next. */
export const CAR_OFFER_STATUS: Record<CarOfferStatus, { label: string; variant: BadgeVariant; line: string }> = {
  draft: { label: "Not sent yet", variant: "neutral", line: "Finish the details, then send it to your agency." },
  submitted: { label: "With your agency", variant: "warning", line: "Your agency is reviewing it. We'll let you know." },
  changes_requested: { label: "Changes needed", variant: "info", line: "Your agency asked for a few changes. Fix them and send it again." },
  approved: { label: "Accepted", variant: "success", line: "Your agency accepted it. It starts earning once it's ready for clients." },
  declined: { label: "Not accepted", variant: "neutral", line: "Your agency didn't accept this car." },
  withdrawn: { label: "Withdrawn", variant: "neutral", line: "You withdrew this car." },
};
