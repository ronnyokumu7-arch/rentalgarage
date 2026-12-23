// src/lib/client-profile/format.ts
// Easy-to-read phone numbers and dates on a client's page.
import { format } from "date-fns";

/** "+254713949914" → "+254 713 949 914". Other numbers are left as they are. */
export function displayPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const m = /^\+254(\d{3})(\d{3})(\d{3})$/.exec(phone.replace(/\s/g, ""));
  return m ? `+254 ${m[1]} ${m[2]} ${m[3]}` : phone;
}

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
