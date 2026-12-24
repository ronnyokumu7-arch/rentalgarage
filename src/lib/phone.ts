/**
 * Phone numbers are stored in one standard form, +254712345678, however they
 * were typed (the backend does this). People still search the way they write
 * numbers — 0712 345 678, 712345678, +254 712 — so searches compare digits.
 */

const HOME_CODE = "254";
const PHONE_LIKE = /^[\d\s+\-().]+$/;

/** The local spelling of a standard Kenyan number: +254712345678 → 0712345678. */
export function localPhone(phone?: string | null): string | null {
  if (!phone || !phone.startsWith(`+${HOME_CODE}`)) return null;
  return `0${phone.slice(1 + HOME_CODE.length)}`;
}

/** Easy to read: "+254713949914" → "+254 713 949 914". Other numbers are left as they are. */
export function displayPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const m = /^\+254(\d{3})(\d{3})(\d{3})$/.exec(phone.replace(/\s/g, ""));
  return m ? `+254 ${m[1]} ${m[2]} ${m[3]}` : phone;
}

/** The digits a phone-number search looks for: "0712 345" → "712345". */
function searchDigits(query: string): string | null {
  const text = query.trim();
  if (!PHONE_LIKE.test(text)) return null;
  let digits = text.replace(/\D/g, "");
  if (digits.length < 3) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith(`${HOME_CODE}0`)) digits = HOME_CODE + digits.slice(4);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  return digits || null;
}

/** True when the search text matches the phone number, however either is written. */
export function phoneMatches(phone: string | null | undefined, query: string): boolean {
  if (!phone) return false;
  const q = query.trim().toLowerCase();
  if (!q) return false;
  if (phone.toLowerCase().includes(q)) return true;
  const digits = searchDigits(q);
  return digits !== null && phone.replace(/\D/g, "").includes(digits);
}
