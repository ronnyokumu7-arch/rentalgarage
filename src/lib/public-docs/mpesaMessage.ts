// src/lib/public-docs/mpesaMessage.ts
// Read a pasted M-Pesa (or Airtel Money) confirmation SMS: the transaction code and
// the amount. Clients find pasting the whole message easier than retyping a code.
//   "QFG34HJ8LX Confirmed. Ksh5,000.00 sent to PRIME RIDES LTD for account INV-0001 on 24/12/26…"
// Typing just the code works too.

export interface MpesaMessage {
  /** The transaction code, upper case, or null when none was found. */
  code: string | null;
  /** The amount in the message, or null when there isn't one. */
  amount: number | null;
}

// Codes are 8–12 letters and digits with at least one of each (so words and
// phone numbers don't match).
const CODE = /\b(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{8,12}\b/;
const CONFIRMED = /\b([A-Z0-9]{8,12})\s+confirmed\b/i;
const AMOUNT = /\b(?:ksh|kes)\s?([\d,]+(?:\.\d{1,2})?)/i;

export function parseMpesaMessage(text: string): MpesaMessage {
  const raw = text.trim();
  if (!raw) return { code: null, amount: null };
  const confirmed = raw.match(CONFIRMED);
  const code = (confirmed?.[1] ?? raw.toUpperCase().match(CODE)?.[0] ?? null)?.toUpperCase() ?? null;
  const money = raw.match(AMOUNT);
  const amount = money ? Number(money[1].replace(/,/g, "")) : null;
  return { code, amount: amount !== null && Number.isFinite(amount) ? amount : null };
}

/** A reference typed for a bank or cash payment: kept as typed, trimmed, at most 100 characters. */
export const cleanReference = (text: string) => text.trim().slice(0, 100);
