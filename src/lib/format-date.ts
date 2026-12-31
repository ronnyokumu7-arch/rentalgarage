// src/lib/format-date.ts
// Dates as people here read them: day first, "31/12/2026", in Kenya time
// (the agency's calendar), whatever the reader's browser language is.

const TZ = "Africa/Nairobi";
const DAY = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** A date-only value ("2027-01-30") is a calendar day, not a UTC instant. */
function toDate(value: string): Date {
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return new Date(dayOnly ? `${value}T12:00:00+03:00` : value);
}

/** "31/12/2026", or "—" when there is no date. */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  return Number.isNaN(date.getTime()) ? "—" : DAY.format(date);
}

/** "31/12/2026 at 14:05", or "—" when there is no date. */
export function formatDayTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = toDate(value);
  return Number.isNaN(date.getTime()) ? "—" : `${DAY.format(date)} at ${TIME.format(date)}`;
}
