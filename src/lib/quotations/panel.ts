// src/lib/quotations/panel.ts
// The Invoices page's Quotations panel (desktop): quotes that have not become a
// booking yet, grouped by where they are in the sales journey (user decision
// 2027-01-01): Sent → Accepted (the agency is told, calls the client and books
// it the usual way; the new booking is linked back and the quote leaves the
// panel). A quote never becomes a booking by itself. Closed quotes (expired, declined, cancelled) count down and
// the server deletes them 7 days after the link's end (jobs/quotation_jobs.py).
import type { Quotation } from "@/lib/api/invoices";

export const QUOTE_KEEP_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type QuoteGroup = "sent" | "accepted" | "closed";

export const QUOTE_GROUPS: { id: QuoteGroup; title: string; hint: string }[] = [
  { id: "sent", title: "Sent", hint: "Waiting for the client to accept" },
  { id: "accepted", title: "Accepted", hint: "Call the client and create the booking" },
  { id: "closed", title: "Expired", hint: "Deleted 7 days after the link ends" },
];

export function quoteGroup(q: Quotation): QuoteGroup | null {
  if (q.booking_id) return null; // booked: its invoice is in the table
  if (q.status === "sent") return "sent";
  if (q.status === "accepted") return "accepted";
  if (q.status === "expired" || q.status === "declined" || q.status === "cancelled") return "closed";
  return null; // drafts are not shared yet
}

/** The panel's quotes by group, newest first (the API already sorts them). */
export function groupQuotes(quotes: Quotation[]): Record<QuoteGroup, Quotation[]> {
  const out: Record<QuoteGroup, Quotation[]> = { sent: [], accepted: [], closed: [] };
  for (const q of quotes) {
    const g = quoteGroup(q);
    if (g) out[g].push(q);
  }
  return out;
}

const inDays = (n: number) => (n <= 0 ? "today" : n === 1 ? "in 1 day" : `in ${n} days`);

/** One short line under the quote: what is happening and until when. */
export function quoteStateLine(q: Quotation, now = Date.now()): string {
  const ends = new Date(q.share_token_expires_at).getTime();
  if (quoteGroup(q) === "closed") {
    const left = Math.max(0, Math.ceil((ends + QUOTE_KEEP_DAYS * DAY_MS - now) / DAY_MS));
    const word = q.status === "declined" ? "Declined" : q.status === "cancelled" ? "Cancelled" : "Expired";
    return `${word} · deletes ${inDays(left)}`;
  }
  if (q.status === "accepted") {
    const pickup = Math.max(0, Math.ceil((new Date(q.pickup_at).getTime() - now) / DAY_MS));
    return `Accepted · pickup ${inDays(pickup)}`;
  }
  return `Link ends ${inDays(Math.max(0, Math.ceil((ends - now) / DAY_MS)))}`;
}

export const quoteLink = (q: Quotation) =>
  `${typeof window === "undefined" ? "" : window.location.origin}/portal/${q.share_token}`;
