// src/components/partner/car/TimeOffKindPicker.tsx
// Why the car is kept free: the owner's own use, or a service.
"use client";

import { User, Wrench, type Icon } from "@phosphor-icons/react";
import type { TimeOffKind } from "@/lib/partner/types";

const OPTIONS: { value: TimeOffKind; label: string; hint: string; icon: Icon }[] = [
  { value: "personal", label: "Personal use", hint: "You need the car", icon: User },
  { value: "service", label: "Service", hint: "Your agency books the garage", icon: Wrench },
];

interface Props {
  value: TimeOffKind;
  onChange: (kind: TimeOffKind) => void;
}

export default function TimeOffKindPicker({ value, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="Reason" className="grid grid-cols-2 gap-3">
      {OPTIONS.map(({ value: option, label, hint, icon: OptionIcon }) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className={`flex min-w-0 items-start gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              selected
                ? "border-primary bg-primary-subtle"
                : "border-surface-border bg-surface hover:bg-surface-hover"
            }`}
          >
            <OptionIcon
              size={18}
              weight={selected ? "fill" : "duotone"}
              aria-hidden="true"
              className={`mt-0.5 shrink-0 ${selected ? "text-primary" : "text-ink-subtle"}`}
            />
            <span className="min-w-0">
              <span className={`block text-sm font-semibold ${selected ? "text-primary" : "text-ink-primary"}`}>{label}</span>
              <span className="block text-xs text-ink-muted">{hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
