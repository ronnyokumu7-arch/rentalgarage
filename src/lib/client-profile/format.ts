// src/lib/client-profile/format.ts
// Easy-to-read phone numbers and dates on a client's page.
import { format } from "date-fns";

export { displayPhone } from "@/lib/phone";

/** "2028-03-07" → "7 Mar 2028". */
export function displayDate(date: string | null | undefined): string | null {
  if (!date) return null;
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? null : format(d, "d MMM yyyy");
}

/** Digits for tel: and WhatsApp links. */
export const phoneDigits = (phone: string | null | undefined) => (phone ?? "").replace(/[^\d+]/g, "");

/** "10 Jul" this year, "10 Jul 2027" otherwise. */
export function shortDate(date: string): string {
  const d = new Date(date);
  return format(d, d.getFullYear() === new Date().getFullYear() ? "d MMM" : "d MMM yyyy");
}
