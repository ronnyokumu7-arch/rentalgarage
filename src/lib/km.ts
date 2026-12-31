// src/lib/km.ts
// Distances and mileage readings: plain numbers, no thousands comma ("270994 km").
// Commas are for money only (user decision 2026-12-31).

/** "270994 km" */
export const km = (n: number): string => `${Math.round(n)} km`;
