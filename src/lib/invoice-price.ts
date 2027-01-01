// src/lib/invoice-price.ts
// What a changed invoice total means. The total typed is the price, exactly as
// typed. It is compared with the booking's original price (at the daily rate on
// file): lower is a discount, higher is a price adjustment. The daily rate on
// file never changes, and a total is never rebuilt from a rate. Clients never
// see "adjustment": a higher price is simply their rental price (clientRental).

export interface InvoicePrice {
  original: number;
  total: number;
  discount: number;
  discountPercent: number;
  adjustment: number;
}

export function invoicePrice(original: number, total: number): InvoicePrice {
  const discount = Math.max(0, original - total);
  return {
    original,
    total,
    discount,
    discountPercent: original > 0 ? (discount / original) * 100 : 0,
    adjustment: Math.max(0, total - original),
  };
}

/** The total for another daily rate: only the rental part moves, fees stay. */
export const totalForRate = (original: number, rateOnFile: number, days: number, rate: number): number =>
  original + (rate - rateOnFile) * days;

/** "14.81": a percentage worked out from the amounts, two decimals at most. */
export const percentText = (percent: number): string => percent.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** The rental as the client sees it (same rule as the invoice PDF and contract):
 *  a price typed higher than the rate on file is simply the rental price, never a
 *  separate "adjustment". `perDay` is null when it isn't whole shillings a day. */
export function clientRental(rate: number, days: number, priceChange: number) {
  const amount = rate * days + Math.max(0, priceChange);
  const perDay = days > 0 && Number.isInteger(amount / days) ? amount / days : null;
  return { amount, perDay };
}
