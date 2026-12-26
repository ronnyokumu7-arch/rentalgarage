/**
 * Phone numbers are stored in one standard form, +254712345678, however they
 * were typed (the backend makes sure of it). Kenya is the home country: a
 * number typed without a country code is read as Kenyan. Numbers from any
 * other country keep their own code and are shown in that country's style.
 *
 * People still search the way they write numbers — 0712 345 678, 712345678,
 * +254 712 — so searches compare digits.
 */
import {
  AsYouType,
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
  type PhoneNumber,
} from "libphonenumber-js/min";
import examples from "libphonenumber-js/mobile/examples";
import { HOME_COUNTRY, PHONE_COUNTRIES, phoneCountry } from "./countries";

export { HOME_COUNTRY, PHONE_COUNTRIES, PINNED_COUNTRIES, flagUrl, phoneCountry } from "./countries";
export type { PhoneCountry } from "./countries";

const HOME_CODE = "254";
const PHONE_LIKE = /^[\d\s+\-().]+$/;
/** The message for a number that cannot exist (the server says the same). */
export const PHONE_HINT = "Enter a full phone number, like 0712 345 678 or +44 7700 900123.";

/** The longest a full number can be (E.164). */
export const MAX_PHONE_DIGITS = 15;

/** Countries that share a calling code: the one a number goes to when it fits none better. */
export const MAIN_COUNTRY_FOR_CODE: Record<string, string> = {
  "1": "US",
  "7": "RU",
  "39": "IT",
  "44": "GB",
  "47": "NO",
  "61": "AU",
  "212": "MA",
  "262": "RE",
  "290": "SH",
  "358": "FI",
  "590": "GP",
  "599": "CW",
};

const dialOf = (country: string) => phoneCountry(country)?.dial ?? HOME_CODE;

const parse = (text: string, country?: string): PhoneNumber | undefined => {
  try {
    return parsePhoneNumberFromString(text, country as CountryCode | undefined);
  } catch {
    return undefined;
  }
};

/** The country a calling code belongs to: the current one when it shares the code. */
function countryForCode(code: string, current?: string): string | undefined {
  if (current && dialOf(current) === code) return current;
  return MAIN_COUNTRY_FOR_CODE[code] ?? PHONE_COUNTRIES.find((c) => c.dial === code)?.code;
}

/** The calling code at the start of these digits (1 to 3 digits long), if any. */
function leadingCode(digits: string): string | undefined {
  for (let len = 1; len <= 3; len++) {
    const code = digits.slice(0, len);
    if (PHONE_COUNTRIES.some((c) => c.dial === code)) return code;
  }
  return undefined;
}

/**
 * The standard form of what was typed, or "" when nothing was: the same rule
 * as the backend. 0712 345 678, 712345678, 254712345678 and +254 (0) 712 345 678
 * all become +254712345678; a number typed with + or 00 keeps its own code.
 * `country` is the country picked beside the box (Kenya unless changed).
 */
export function toStandardPhone(text: string | null | undefined, country: string = HOME_COUNTRY): string {
  const raw = (text ?? "").trim();
  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  let international = raw.startsWith("+");
  if (!international && digits.startsWith("00")) {
    international = true;
    digits = digits.slice(2);
  }
  const dial = dialOf(country);
  // "254712345678" typed into the box: the code is already there.
  if (!international && digits.startsWith(dial) && !parse(digits, country)?.isPossible()) {
    const full = parse(`+${digits}`);
    if (full?.isPossible()) international = true;
  }
  if (international) {
    const full = parse(`+${digits}`);
    return full?.isPossible() ? full.number : `+${digits}`;
  }
  const local = parse(digits, country);
  if (local?.isPossible()) return local.number;
  return `+${dial}${digits.replace(/^0/, "")}`;
}

/** True when the number has the right length for its country. */
export function isPossiblePhone(phone: string | null | undefined): boolean {
  return Boolean(phone && parse(phone)?.isPossible());
}

/** A standard number split for the phone box: its country and the digits after the code. */
export function splitPhone(
  phone: string | null | undefined,
  fallbackCountry: string = HOME_COUNTRY
): { country: string; national: string } {
  const standard = phone?.startsWith("+") ? phone.replace(/[^\d+]/g, "") : toStandardPhone(phone, fallbackCountry);
  if (!standard) return { country: fallbackCountry, national: "" };
  const parsed = parse(standard);
  if (parsed) {
    const country = parsed.country ?? countryForCode(parsed.countryCallingCode, fallbackCountry) ?? fallbackCountry;
    return { country, national: parsed.nationalNumber };
  }
  const digits = standard.slice(1);
  const code = leadingCode(digits);
  if (!code) return { country: fallbackCountry, national: digits };
  return { country: countryForCode(code, fallbackCountry) ?? fallbackCountry, national: digits.slice(code.length) };
}

/** Kenyan digits in threes: 712 345 678, or 0712 345 678 while still typed with the 0. */
function kenyanGroups(digits: string): string {
  const zero = digits.startsWith("0") ? "0" : "";
  const rest = digits.slice(zero.length);
  const groups = [rest.slice(0, 3), rest.slice(3, 6), rest.slice(6)].filter(Boolean);
  return zero + groups.join(" ");
}

/**
 * The digits after the country code, spaced the way that country writes them:
 * Kenya 712 345 678, UK 7700 900123, US 415 555 0100. Works while typing.
 */
export function formatNational(digits: string, country: string): string {
  if (!digits) return "";
  if (country === HOME_COUNTRY) return kenyanGroups(digits);
  if (digits.startsWith("0")) return new AsYouType(country as CountryCode).input(digits);
  const dial = dialOf(country);
  const spaced = new AsYouType().input(`+${dial}${digits}`);
  return spaced.startsWith(`+${dial}`) ? spaced.slice(dial.length + 1).trim() : digits;
}

/** A sample number for the box's placeholder, in the country's own spacing. */
export function examplePhone(country: string): string {
  if (country === HOME_COUNTRY) return "712 345 678";
  const sample = getExampleNumber(country as CountryCode, examples);
  return sample ? formatNational(sample.nationalNumber, country) : "";
}

/** The local spelling of a standard Kenyan number: +254712345678 → 0712345678. */
export function localPhone(phone?: string | null): string | null {
  if (!phone || !phone.startsWith(`+${HOME_CODE}`)) return null;
  return `0${phone.slice(1 + HOME_CODE.length)}`;
}

/**
 * Easy to read, in the number's own country style: "+254713949914" →
 * "+254 713 949 914", "+14155550100" → "+1 415 555 0100",
 * "+447700900123" → "+44 7700 900123". Anything else is left as it is.
 */
export function displayPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const compact = phone.replace(/\s/g, "");
  const kenyan = /^\+254(\d{3})(\d{3})(\d{3})$/.exec(compact);
  if (kenyan) return `+254 ${kenyan[1]} ${kenyan[2]} ${kenyan[3]}`;
  if (!compact.startsWith("+")) return phone;
  const parsed = parse(compact);
  return parsed?.isPossible() ? parsed.formatInternational() : phone;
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
