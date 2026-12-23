// src/components/partner/car/InsuranceCard.tsx
// The partner keeps the car's insurance up to date. Saves go live and the agency is told.
"use client";

import { CalendarBlank, Hash, ShieldCheck } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import SubmitButton from "@/components/auth/SubmitButton";
import PortalCard from "@/components/partner/shared/PortalCard";
import { useInsuranceForm, type InsuranceValues } from "@/hooks/partner/portal/useInsuranceForm";
import { openDatePicker } from "@/lib/date-input";
import type { PortalCarUpdate } from "@/lib/partner/types";

interface Props {
  car: InsuranceValues;
  description?: string;
  hint?: string;
  save: (data: PortalCarUpdate) => Promise<unknown>;
  saving: boolean;
}

export default function InsuranceCard({ car, save, saving, description, hint }: Props) {
  const form = useInsuranceForm(car, save);
  return (
    <PortalCard
      icon={ShieldCheck}
      title="Insurance"
      description={description ?? "Keep the policy current so the car can keep earning."}
    >
      <form onSubmit={form.onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AuthTextField
            label="Policy number"
            icon={Hash}
            value={form.number}
            onChange={(e) => form.setNumber(e.target.value)}
            maxLength={100}
            placeholder="e.g. POL-2026-001"
          />
          <AuthTextField
            label="Expiry date"
            icon={CalendarBlank}
            type="date"
            min={form.minDate}
            value={form.expiry}
            onChange={(e) => form.setExpiry(e.target.value)}
            onClick={(e) => openDatePicker(e.currentTarget)}
            error={form.expiryError}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-subtle">
            {hint ?? "Renewed? Update the date and upload the new certificate below."}
          </p>
          <div className="sm:w-44">
            <SubmitButton
              loading={saving}
              loadingLabel="Saving..."
              disabled={!form.changed || Boolean(form.expiryError)}
            >
              Save insurance
            </SubmitButton>
          </div>
        </div>
      </form>
    </PortalCard>
  );
}
