// src/lib/whole-money.ts
// Prices are whole shillings: a rate, total, discount or fee never has cents.
// (Payments and refunds are recorded as the money really moved.)

export const NO_CENTS = "Use whole shillings, without cents.";

/** A typed price: digits only, 0 or more. */
export const isWholeAmount = (value: string): boolean => /^\d+(\.0{1,2})?$/.test(value.trim());

/** An amount for a price box: "4000", not "4000.00". */
export const amountInput = (value: number | string | null | undefined): string => {
  const n = Number(value);
  return value == null || value === "" || !Number.isFinite(n) ? "" : String(n);
};
