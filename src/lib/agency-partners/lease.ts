// src/lib/agency-partners/lease.ts
// Lease periods: 1 to 12 months. Same rules as the backend (app/partners/leases.py),
// so the end date shown before sending is the one the contract will carry.

export const LEASE_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/** "1 month", "6 months", "12 months (1 year)" */
export const monthsText = (months: number) =>
  months === 12 ? "12 months (1 year)" : `${months} ${months === 1 ? "month" : "months"}`;

const parse = (day: string) => day.slice(0, 10).split("-").map(Number) as [number, number, number];
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const lastOfMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Same day `months` later, clamped to the month's last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(day: string, months: number): string {
  const [y, m, d] = parse(day);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return iso(ny, nm, Math.min(d, lastOfMonth(ny, nm)));
}

/** The lease's last day: the day before the same date `months` later. */
export function leaseLastDay(firstDay: string, months: number): string {
  const next = addMonths(firstDay, months);
  const t = Date.parse(`${next}T00:00:00Z`) - 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}
