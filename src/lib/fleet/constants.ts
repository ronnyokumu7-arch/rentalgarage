// src/lib/fleet/constants.ts
/** Plate — no space, uppercase: "KDT 002A" → "KDT002A" */
export function formatPlate(plate?: string | null): string {
  if (!plate) return "—";
  return plate.replace(/\s+/g, "").toUpperCase();
}

export function formatMoney(amount: number | string | null | undefined, currency = "KES"): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (!n && n !== 0) return `${currency} —`;
  return `${currency} ${Number(n).toLocaleString()}`;
}
