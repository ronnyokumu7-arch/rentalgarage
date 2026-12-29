// src/components/fleet/new-vehicle/VehiclePreviewCard.tsx
// The car as it will look in the fleet, filled in live while the add-car form is typed.
"use client";

import { ShieldCheck, ShieldWarning } from "@phosphor-icons/react";
import CarBrandLogo from "@/components/fleet/CarBrandLogo";
import { BODY_TYPES } from "@/lib/fleet/body-types";
import type { NewVehicleFormState } from "@/hooks/fleet/useNewVehicleForm";

const money = (value: string) => {
  const n = parseFloat(value);
  return n > 0 ? n.toLocaleString("en-KE", { maximumFractionDigits: 2 }) : null;
};

export default function VehiclePreviewCard({
  form,
  compact = false,
}: {
  form: NewVehicleFormState;
  compact?: boolean;
}) {
  const { formData } = form;
  const name = [formData.make, formData.model].filter(Boolean).join(" ") || "New car";
  const body = BODY_TYPES.find((b) => b.value === formData.body_type)?.label;
  const facts = [formData.year, body, formData.seats && `${formData.seats} seats`].filter(Boolean).join(" · ");
  const rate = money(formData.daily_rate);
  const deposit = money(formData.deposit_amount);
  const insured = Boolean(formData.insurance_number && formData.insurance_expiry);

  return (
    <div className="overflow-hidden rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-card)]">
      <div className={`flex items-center gap-3 ${compact ? "p-3" : "p-4"}`}>
        <CarBrandLogo make={formData.make} size={compact ? "md" : "lg"} />
        <div className="min-w-0 flex-1">
          <p className={`truncate font-bold text-ink-primary ${compact ? "text-sm" : "text-base"}`}>{name}</p>
          <p className="truncate text-xs text-ink-muted">{facts || "Year, body type and seats"}</p>
        </div>
        <span
          className={`shrink-0 rounded-ui border border-surface-border-strong bg-bg px-2 py-1 font-mono text-xs font-bold tracking-wider ${
            formData.plate_number ? "text-ink-primary" : "text-ink-faint"
          }`}
        >
          {formData.plate_number || "KXX 000X"}
        </span>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 border-t border-surface-border">
          <div className="p-4">
            <p className="text-2xs font-semibold uppercase tracking-wider text-ink-muted">Daily rate</p>
            <p className="mt-1 text-xl font-bold text-ink-primary">
              {rate ? (
                <>
                  <span className="mr-1 text-xs font-semibold text-ink-muted">KES</span>
                  {rate}
                </>
              ) : (
                <span className="text-ink-faint">—</span>
              )}
            </p>
          </div>
          <div className="border-l border-surface-border p-4">
            <p className="text-2xs font-semibold uppercase tracking-wider text-ink-muted">Deposit</p>
            <p className="mt-1 text-xl font-bold text-ink-primary">
              {deposit ? (
                <>
                  <span className="mr-1 text-xs font-semibold text-ink-muted">KES</span>
                  {deposit}
                </>
              ) : (
                <span className="text-base font-semibold text-ink-muted">None</span>
              )}
            </p>
          </div>
        </div>
      )}

      <div
        className={`flex items-center gap-2 border-t border-surface-border px-4 py-2.5 text-xs font-medium ${
          insured ? "text-success-text" : "text-ink-muted"
        }`}
      >
        {insured ? (
          <ShieldCheck size={16} weight="fill" aria-hidden="true" />
        ) : (
          <ShieldWarning size={16} aria-hidden="true" />
        )}
        {insured ? "Insured · can be activated right away" : "Needs insurance before it can be activated"}
      </div>
    </div>
  );
}
