// src/lib/fleet/insurance.ts
// A car's own insurance cover and excess (user decisions 2026-12-24). The contract's
// "Insurance Excess" clause uses them; no excess = no clause.
import { NO_CENTS } from "@/lib/whole-money";
import type { InsuranceCover, Vehicle } from "@/lib/types";

export const COVER_OPTIONS: { value: InsuranceCover; label: string }[] = [
  { value: "comprehensive", label: "Comprehensive" },
  { value: "third_party_fire_theft", label: "Third party, fire & theft" },
  { value: "third_party_only", label: "Third party only" },
];

export const coverLabel = (cover?: string | null) => COVER_OPTIONS.find((o) => o.value === cover)?.label ?? null;

/** How the excess is set: none, a fixed amount, or a percentage of the claim (with a minimum). */
export type ExcessKind = "none" | "amount" | "percent";

export interface InsuranceDraft {
  insurance_company: string;
  insurance_cover: InsuranceCover | "";
  excess_kind: ExcessKind;
  /** The fixed amount, or the minimum for a percentage. */
  excess_amount: string;
  excess_percent: string;
}

export const EMPTY_INSURANCE: InsuranceDraft = {
  insurance_company: "",
  insurance_cover: "",
  excess_kind: "none",
  excess_amount: "",
  excess_percent: "",
};

const text = (v: number | string | null | undefined) => (v === null || v === undefined ? "" : String(Number(v)));

export function insuranceDraftFrom(vehicle: Vehicle): InsuranceDraft {
  const percent = text(vehicle.excess_percent);
  const amount = text(vehicle.excess_amount);
  return {
    insurance_company: vehicle.insurance_company ?? "",
    insurance_cover: vehicle.insurance_cover ?? "",
    excess_kind: percent ? "percent" : amount && Number(amount) > 0 ? "amount" : "none",
    excess_amount: amount,
    excess_percent: percent,
  };
}

/** Field problems, keyed by field (empty = fine). */
export function insuranceProblems(d: InsuranceDraft): Partial<Record<keyof InsuranceDraft, string>> {
  const out: Partial<Record<keyof InsuranceDraft, string>> = {};
  const amount = d.excess_amount.trim() === "" ? null : Number(d.excess_amount);
  const percent = d.excess_percent.trim() === "" ? null : Number(d.excess_percent);
  if (d.excess_kind === "amount" && !(amount !== null && amount > 0)) out.excess_amount = "Enter the excess amount.";
  if (d.excess_kind === "percent") {
    if (!(percent !== null && percent > 0 && percent <= 100))
      out.excess_percent = "Enter a percentage above 0, up to 100.";
    if (amount !== null && !(amount >= 0)) out.excess_amount = "Enter 0 or more, or leave it empty.";
  }
  if (d.excess_kind !== "none" && !out.excess_amount && amount !== null && !Number.isInteger(amount))
    out.excess_amount = NO_CENTS;
  return out;
}

/** What the server stores. Clearing the excess sends nulls. */
export function insurancePayload(d: InsuranceDraft) {
  const amount = d.excess_amount.trim() === "" ? null : Number(d.excess_amount);
  const percent = d.excess_percent.trim() === "" ? null : Number(d.excess_percent);
  return {
    insurance_company: d.insurance_company.trim() || null,
    insurance_cover: d.insurance_cover || null,
    excess_amount: d.excess_kind === "none" ? null : amount && amount > 0 ? amount : null,
    excess_percent: d.excess_kind === "percent" ? percent : null,
  };
}

/** "KES 50,000", "2.5% of the claim (at least KES 15,000)", or null. Same wording as the contract. */
export function excessText(vehicle: Pick<Vehicle, "excess_amount" | "excess_percent">, currency = "KES") {
  const amount =
    vehicle.excess_amount === null || vehicle.excess_amount === undefined ? 0 : Number(vehicle.excess_amount);
  const percent =
    vehicle.excess_percent === null || vehicle.excess_percent === undefined ? 0 : Number(vehicle.excess_percent);
  const money = (n: number) => `${currency} ${n.toLocaleString()}`;
  if (percent > 0) return `${percent}% of the claim${amount > 0 ? ` (at least ${money(amount)})` : ""}`;
  return amount > 0 ? money(amount) : null;
}
