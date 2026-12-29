// src/lib/tax-pin.ts
// A client's optional KRA PIN (or foreign tax ID). The server saves it the same way:
// no spaces, capitals (app/core/standard_text.py: tax_pin).

export const TAX_PIN_LABEL = "KRA PIN";
export const TAX_PIN_PLACEHOLDER = "e.g. A012345678Z";
export const TAX_PIN_HINT = "Optional. Shown on invoices and receipts.";
export const TAX_PIN_MAX = 20;

export function tidyTaxPin(value: string): string {
  return value.replace(/\s+/g, "").toUpperCase();
}
