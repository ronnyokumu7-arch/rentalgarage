// src/components/fleet/CarInsuranceFields.tsx
// The car's insurer, cover and excess, in the new-car form and the car's edit window.
// The contract's Insurance Excess clause is filled in from these.
"use client";

import ChoiceCard from "@/components/booking-detail/ChoiceCard";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import {
  COVER_OPTIONS,
  type ExcessKind,
  type InsuranceDraft,
  excessText,
  insurancePayload,
  insuranceProblems,
} from "@/lib/fleet/insurance";
import type { InsuranceCover } from "@/lib/types";

const KINDS: { value: ExcessKind; label: string }[] = [
  { value: "none", label: "No excess" },
  { value: "amount", label: "Fixed amount" },
  { value: "percent", label: "% of the claim" },
];

export default function CarInsuranceFields({
  value,
  onChange,
  currency = "KES",
  showErrors = false,
}: {
  value: InsuranceDraft;
  onChange: (next: InsuranceDraft) => void;
  currency?: string;
  /** Show problems before the field is touched (after a save attempt). */
  showErrors?: boolean;
}) {
  const set = (patch: Partial<InsuranceDraft>) => onChange({ ...value, ...patch });
  const problems = insuranceProblems(value);
  const err = (key: keyof InsuranceDraft, raw: string) => (showErrors || raw.trim() !== "" ? problems[key] : undefined);
  const preview = value.excess_kind === "none" ? null : excessText(insurancePayload(value), currency);

  return (
    <div className="space-y-3" data-car-insurance>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField
          label="Insurer"
          placeholder="e.g. Jubilee Insurance"
          maxLength={120}
          value={value.insurance_company}
          onChange={(e) => set({ insurance_company: e.target.value })}
        />
        <SelectField
          label="Cover"
          placeholder="Choose the cover"
          options={COVER_OPTIONS}
          value={value.insurance_cover}
          onChange={(e) => set({ insurance_cover: e.target.value as InsuranceCover })}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-2xs font-semibold uppercase tracking-wider text-ink-muted">
          Excess the renter pays
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Excess the renter pays">
          {KINDS.map((k) => (
            <ChoiceCard
              key={k.value}
              label={k.label}
              selected={value.excess_kind === k.value}
              onSelect={() => set({ excess_kind: k.value })}
            />
          ))}
        </div>
      </fieldset>

      {value.excess_kind === "amount" && (
        <TextField
          label={`Excess per incident (${currency})`}
          required
          type="number"
          inputMode="decimal"
          min={1}
          step="any"
          placeholder="e.g. 50000"
          value={value.excess_amount}
          onChange={(e) => set({ excess_amount: e.target.value })}
          error={err("excess_amount", value.excess_amount)}
        />
      )}
      {value.excess_kind === "percent" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            label="Percentage of the claim"
            required
            type="number"
            inputMode="decimal"
            min={0.01}
            max={100}
            step="any"
            placeholder="e.g. 2.5"
            value={value.excess_percent}
            onChange={(e) => set({ excess_percent: e.target.value })}
            error={err("excess_percent", value.excess_percent)}
          />
          <TextField
            label={`At least (${currency})`}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="e.g. 15000 (optional)"
            value={value.excess_amount}
            onChange={(e) => set({ excess_amount: e.target.value })}
            error={err("excess_amount", value.excess_amount)}
          />
        </div>
      )}

      <p className="text-xs text-ink-muted">
        {preview
          ? `The contract says the renter pays ${preview} per incident.`
          : value.excess_kind === "none"
            ? "No excess clause in this car's contracts."
            : "Fill in the excess to see what the contract will say."}
      </p>
    </div>
  );
}
