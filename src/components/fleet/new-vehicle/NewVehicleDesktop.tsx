// src/components/fleet/new-vehicle/NewVehicleDesktop.tsx
// Add a car on a computer: every section on one wide page, with a pinned panel that
// shows the car taking shape, what's left, and the Add button.
"use client";

import Link from "next/link";
import { ArrowLeft, Plus } from "@phosphor-icons/react";
import Button from "@/components/ui/Button";
import SetupChecklist from "@/components/fleet/new-vehicle/SetupChecklist";
import VehiclePreviewCard from "@/components/fleet/new-vehicle/VehiclePreviewCard";
import {
  CarFields,
  DocumentFields,
  DraftNotice,
  ExtraFields,
  InsuranceFields,
  PriceFields,
  SectionCardShell,
  SectionHeading,
} from "@/components/fleet/new-vehicle/NewVehicleSections";
import type { NewVehicleFormState } from "@/hooks/fleet/useNewVehicleForm";

export default function NewVehicleDesktop({ form }: { form: NewVehicleFormState }) {
  const finishing = form.pendingVehicleId !== null;

  return (
    <form onSubmit={form.handleSubmit} noValidate className="mx-auto w-full max-w-[1400px] pb-8 pt-2">
      <div className="mb-8">
        <Link
          href="/dashboard/fleet"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Fleet
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary xl:text-3xl">Add a car</h1>
        <p className="mt-1 text-sm text-ink-muted">
          It joins your fleet as pending. Activate it when it&apos;s ready to rent.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          <SectionCardShell id="section-car">
            <SectionHeading step={1} title="The car" description="What it is and how to recognise it." />
            <CarFields form={form} />
          </SectionCardShell>

          <SectionCardShell id="section-price">
            <SectionHeading
              step={2}
              title="Price & mileage"
              description="What clients pay, and where the odometer is today."
            />
            <PriceFields form={form} />
          </SectionCardShell>

          <SectionCardShell id="section-insurance">
            <SectionHeading
              step={3}
              title="Insurance"
              description="The cover and the excess go into this car's contracts."
            />
            <InsuranceFields form={form} />
          </SectionCardShell>

          <SectionCardShell id="section-documents">
            <SectionHeading step={4} title="Documents" description="Kept with the car. A clear phone photo is fine." />
            <DocumentFields form={form} />
          </SectionCardShell>

          <SectionCardShell id="section-extras">
            <SectionHeading step={5} title="Extras" description="Optional details for the handover and your team." />
            <ExtraFields form={form} />
          </SectionCardShell>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <VehiclePreviewCard form={form} />

          <div className="rounded-ui border border-surface-border bg-surface p-4 shadow-[var(--shadow-card)]">
            <p className="mb-2 px-2 text-2xs font-semibold uppercase tracking-wider text-ink-muted">Checklist</p>
            <SetupChecklist form={form} />
            <div className="mt-4 space-y-2 border-t border-surface-border pt-4">
              <Button type="submit" icon={Plus} loading={form.loading} fullWidth className="h-12 text-base">
                {finishing ? "Finish adding the car" : "Add car to fleet"}
              </Button>
              <Link
                href="/dashboard/fleet"
                className="block rounded-ui py-2 text-center text-sm font-medium text-ink-muted transition-colors hover:text-ink-primary"
              >
                Cancel
              </Link>
            </div>
          </div>

          <DraftNotice form={form} />
        </aside>
      </div>
    </form>
  );
}
