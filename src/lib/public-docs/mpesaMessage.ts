// src/lib/public-docs/mpesaMessage.ts
// Read a pasted M-Pesa (or Airtel Money) confirmation SMS: the transaction code and
// the amount. Clients find pasting the whole message easier than retyping a code.
//   "QFG34HJ8LX Confirmed. Ksh5,000.00 sent to PRIME RIDES LTD for account INV-0001 on 24/12/26…"
// Typing just the code works too. Money is whole shillings: the decimals are ignored.

export interface MpesaMessage {
  /** The transaction code, upper case, or null when none was found. */
  code: string | null;
  /** The whole shillings in the message ("Ksh5,000.00" is 5000), or null when there isn't one. */
  amount: number | null;
}

// Codes are 8–12 letters and digits with at least one of each (so words and
// phone numbers don't match).
const CODE = /\b(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{8,12}\b/;
// The word before "Confirmed" is the code when it has a digit, or is exactly 10 letters
// (an M-Pesa code can be all letters). "Transaction confirmed" is not a code.
const CONFIRMED = /\b((?=[A-Z]*\d)[A-Z0-9]{8,12}|[A-Z]{10})\s+confirmed\b/i;
// The first amount is the payment; the balance and the cost come after it.
const AMOUNT = /\b(?:kshs?|kes)[\s.]*(\d[\d,]*)/i;

export function parseMpesaMessage(text: string): MpesaMessage {
  const raw = text.trim();
  if (!raw) return { code: null, amount: null };
  const code = raw.match(CONFIRMED)?.[1] ?? raw.toUpperCase().match(CODE)?.[0] ?? null;
  const shillings = raw.match(AMOUNT)?.[1];
  return {
    code: code?.toUpperCase() ?? null,
    amount: shillings ? Number(shillings.replace(/,/g, "")) : null,
  };
}

/** A reference typed for a bank or cash payment: kept as typed, trimmed, at most 100 characters. */
export const cleanReference = (text: string) => text.trim().slice(0, 100);
