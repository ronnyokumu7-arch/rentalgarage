/**
 * A sample number for a phone box's placeholder. Kept out of lib/phone's main
 * file on purpose: the sample numbers are a large table, and only the phone
 * box needs them, not every list that shows a number.
 */
import { getExampleNumber, type CountryCode } from "libphonenumber-js/min";
import examples from "libphonenumber-js/mobile/examples";
import { HOME_COUNTRY, formatNational } from "./index";

/** A sample number for the box's placeholder, in the country's own spacing. */
export function examplePhone(country: string): string {
  if (country === HOME_COUNTRY) return "712 345 678";
  const sample = getExampleNumber(country as CountryCode, examples);
  return sample ? formatNational(sample.nationalNumber, country) : "";
}
