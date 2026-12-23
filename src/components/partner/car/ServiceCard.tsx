// src/components/partner/car/ServiceCard.tsx
// The next service mileage, from the latest service tag. The agency keeps the mileage itself.
"use client";

import { Wrench } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import SubmitButton from "@/components/auth/SubmitButton";
import PortalCard from "@/components/partner/shared/PortalCard";
import { useNextServiceForm } from "@/hooks/partner/portal/useNextServiceForm";
import { km } from "@/lib/partner/format";
import type { PortalCarDetail, PortalCarUpdate } from "@/lib/partner/types";

interface Props {
  car: PortalCarDetail;
  save: (data: PortalCarUpdate) => Promise<unknown>;
  saving: boolean;
}

export default function ServiceCard({ car, save, saving }: Props) {
  const form = useNextServiceForm(car.next_service_km, car.current_mileage, save);
  return (
    <PortalCard
      icon={Wrench}
      title="Servicing"
      description="Serviced recently? Set the next service and upload the service record below."
    >
      <form onSubmit={form.onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-ui bg-surface-sunken px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Mileage now</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-ink-primary">{km(car.current_mileage)}</p>
          </div>
          <AuthTextField
            label="Next service at (km)"
            icon={Wrench}
            inputMode="numeric"
            value={form.value}
            onChange={(e) => form.setValue(e.target.value)}
            placeholder="e.g. 60000"
            error={form.error}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-subtle">Your agency updates the mileage after each trip.</p>
          <div className="sm:w-44">
            <SubmitButton loading={saving} loadingLabel="Saving..." disabled={!form.changed || Boolean(form.error)}>
              Save
            </SubmitButton>
          </div>
        </div>
      </form>
    </PortalCard>
  );
}
