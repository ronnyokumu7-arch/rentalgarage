// src/lib/booking-detail/charges.ts
// Extra charges added when a car comes back. Values mirror the backend's ChargeKind.
import type { ChargeKind } from "@/lib/api/bookingDetail";

export const CHARGE_OPTIONS: { value: ChargeKind; label: string; placeholder: string }[] = [
  { value: "late_return", label: "Late return", placeholder: "e.g. Back 5 hours late" },
  { value: "fuel", label: "Fuel", placeholder: "e.g. Half a tank short" },
  { value: "damage", label: "Damage", placeholder: "e.g. Cracked side mirror" },
  { value: "cleaning", label: "Cleaning", placeholder: "e.g. Seats stained" },
  { value: "tolls", label: "Tolls & parking", placeholder: "e.g. Expressway tolls" },
  { value: "fine", label: "Traffic fine", placeholder: "e.g. Speeding on Thika Road" },
  { value: "other", label: "Other", placeholder: "Say what it's for" },
];

export const chargeLabel = (kind: ChargeKind) => CHARGE_OPTIONS.find((o) => o.value === kind)?.label ?? "Charge";
