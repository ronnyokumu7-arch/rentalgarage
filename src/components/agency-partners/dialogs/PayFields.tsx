// src/components/agency-partners/dialogs/PayFields.tsx
// How a partner's car is paid: per trip day or a fixed monthly amount, the amount, and for
// monthly cars what a personal-use day costs the partner. Used by assign, change rate and accept offer.
"use client";

import { CalendarCheck, Car, User, type Icon } from "@phosphor-icons/react";
import TextField from "@/components/forms/TextField";
import RateField from "@/components/agency-partners/dialogs/RateField";
import type { CarPayForm } from "@/hooks/agency-partners/useCarPayForm";
import { money } from "@/lib/agency-partners/format";
import type { RateType } from "@/lib/agency-partners/types";

const CHOICES: { value: RateType; label: string; hint: string; icon: Icon }[] = [
  { value: "daily", label: "Per trip day", hint: "Earns for every day it's out with a client", icon: Car },
  { value: "monthly", label: "Fixed monthly", hint: "Paid every month, worked or not", icon: CalendarCheck },
];

interface Props {
  form: CarPayForm;
  /** The partner chose already (car offers): show it, don't let it change. */
  fixedType?: boolean;
  rateError?: string;
  personalError?: string;
  autoFocus?: boolean;
}

function TypePicker({ value, onChange }: { value: RateType; onChange: (t: RateType) => void }) {
  return (
    <div role="radiogroup" aria-label="How the partner is paid" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {CHOICES.map(({ value: option, label, hint, icon: OptionIcon }) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className={`flex min-w-0 items-start gap-3 rounded-ui border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              selected ? "border-primary bg-primary-subtle" : "border-surface-border bg-surface hover:bg-surface-hover"
            }`}
          >
            <OptionIcon
              size={18}
              weight={selected ? "fill" : "duotone"}
              aria-hidden="true"
              className={`mt-0.5 shrink-0 ${selected ? "text-primary" : "text-ink-subtle"}`}
            />
            <span className="min-w-0">
              <span className={`block text-sm font-semibold ${selected ? "text-primary" : "text-ink-primary"}`}>
                {label}
              </span>
              <span className="block text-xs text-ink-muted">{hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function PayFields({ form, fixedType = false, rateError, personalError, autoFocus }: Props) {
  const choice = CHOICES.find((c) => c.value === form.type);
  return (
    <div className="space-y-4">
      {fixedType ? (
        <p className="rounded-ui bg-surface-hover px-3 py-2.5 text-sm text-ink-secondary">
          The partner asked to be paid{" "}
          <span className="font-semibold text-ink-primary">{choice?.label.toLowerCase()}</span>.
        </p>
      ) : (
        <TypePicker value={form.type} onChange={form.setType} />
      )}
      <RateField type={form.type} value={form.rate} onChange={form.setRate} error={rateError} autoFocus={autoFocus} />
      {form.type === "monthly" && (
        <TextField
          label="Personal-use price per day (KES)"
          icon={User}
          inputMode="decimal"
          autoComplete="off"
          placeholder={
            form.fallback ? `${Number(form.fallback).toLocaleString("en-KE")} (5% of the monthly pay)` : "Optional"
          }
          value={form.personal}
          onChange={(e) => form.setPersonal(e.target.value)}
          error={form.personalError ?? personalError}
          hint={`Taken from the partner's pay for each day they use the car themselves.${
            form.fallback
              ? ` Leave empty to charge ${money(form.fallback)} (5% of the monthly pay).`
              : " Leave empty to charge 5% of the monthly pay."
          } The partner sees this price, so it doesn't have to be your client price.`}
        />
      )}
    </div>
  );
}
