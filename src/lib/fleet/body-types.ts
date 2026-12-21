// src/lib/fleet/body-types.ts
// The body types a car can have. Keys match the backend (app/models/vehicles.py BODY_TYPES).
export const BODY_TYPES = [
  { value: "hatchback", label: "Hatchback", seats: 5 },
  { value: "sedan", label: "Sedan", seats: 5 },
  { value: "station_wagon", label: "Station wagon", seats: 5 },
  { value: "mid_suv", label: "Mid SUV", seats: 5 },
  { value: "suv", label: "SUV", seats: 7 },
  { value: "pickup", label: "Pickup", seats: 5 },
  { value: "van", label: "Van", seats: 8 },
  { value: "minibus", label: "Minibus", seats: 14 },
  { value: "coupe", label: "Coupe", seats: 4 },
  { value: "convertible", label: "Convertible", seats: 4 },
] as const;

export type BodyType = (typeof BODY_TYPES)[number]["value"];

export const MAX_SEATS = 60;

export const BODY_TYPE_OPTIONS = BODY_TYPES.map(({ value, label }) => ({ value, label }));

export function bodyTypeLabel(value: string | null | undefined): string | null {
  return BODY_TYPES.find((b) => b.value === value)?.label ?? null;
}

/** The usual seat count for a body type, used to pre-fill the seats box. */
export function typicalSeats(value: string): number | null {
  return BODY_TYPES.find((b) => b.value === value)?.seats ?? null;
}

/** "Mid SUV · 5 seats", or null when neither is known. */
export function bodyAndSeats(bodyType: string | null | undefined, seats: number | null | undefined): string | null {
  const parts = [bodyTypeLabel(bodyType), seats ? `${seats} seats` : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

/** Seats typed in a box: a whole number from 1 to MAX_SEATS, else null. */
export function parseSeats(text: string): number | null {
  const n = Number(text.trim());
  return Number.isInteger(n) && n >= 1 && n <= MAX_SEATS ? n : null;
}
