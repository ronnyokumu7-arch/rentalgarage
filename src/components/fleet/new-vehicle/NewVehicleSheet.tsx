// src/components/fleet/new-vehicle/NewVehicleSheet.tsx
// Add a car on a phone: a full-screen sheet, one short step at a time, with the
// buttons at thumb height. Opened from the fleet list without leaving the page.
"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, X } from "@phosphor-icons/react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import VehiclePreviewCard from "@/components/fleet/new-vehicle/VehiclePreviewCard";
import {
  CarFields,
  DocumentFields,
  DraftNotice,
  ExtraFields,
  InsuranceFields,
  PriceFields,
  SectionHeading,
} from "@/components/fleet/new-vehicle/NewVehicleSections";
import { NEW_VEHICLE_STEPS, useNewVehicleForm, type NewVehicleFormState } from "@/hooks/fleet/useNewVehicleForm";

const STEP_TEXT: Record<string, { title: string; description: string }> = {
  car: { title: "The car", description: "What it is and how to recognise it." },
  price: { title: "Price & mileage", description: "What clients pay, and the odometer today." },
  insurance: { title: "Insurance", description: "Optional now. Needed before the car can be activated." },
  documents: { title: "Documents & extras", description: "All optional. A clear phone photo is fine." },
};

function StepBody({ stepId, form }: { stepId: string; form: NewVehicleFormState }) {
  if (stepId === "car") return <CarFields form={form} />;
  if (stepId === "price") return <PriceFields form={form} />;
  if (stepId === "insurance") return <InsuranceFields form={form} />;
  return (
    <div className="space-y-6">
      <DocumentFields form={form} />
      <ExtraFields form={form} />
      <div>
        <p className="mb-2 text-2xs font-semibold uppercase tracking-wider text-ink-muted">Your car</p>
        <VehiclePreviewCard form={form} compact />
      </div>
    </div>
  );
}

export default function NewVehicleSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const form = useNewVehicleForm({ onDone: onClose });
  const [index, setIndex] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  // A car saved earlier with documents left goes straight to the last step.
  const pending = form.pendingVehicleId !== null;
  useEffect(() => {
    if (pending) setIndex(NEW_VEHICLE_STEPS.length - 1);
  }, [pending]);
  // Every time it opens, start at the top of the first unfinished step.
  useEffect(() => {
    if (open && !pending) setIndex(0);
  }, [open, pending]);

  const step = NEW_VEHICLE_STEPS[index];
  const last = index === NEW_VEHICLE_STEPS.length - 1;
  const text = STEP_TEXT[step.id];

  const go = (next: number) => {
    setIndex(next);
    bodyRef.current?.closest(".overflow-y-auto")?.scrollTo({ top: 0 });
  };
  const next = () => {
    if (!form.checkStep(step.id)) return;
    if (last) void form.handleSubmit();
    else {
      form.clearErrors();
      go(index + 1);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      presentation="fullscreen"
      showCloseButton={false}
      closeDisabled={form.loading}
      ariaLabel="Add a car"
      bodyClassName="!p-0"
      header={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={index > 0 && !pending ? () => go(index - 1) : onClose}
            disabled={form.loading}
            className="-ml-2 rounded-ui p-2 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:opacity-50"
            aria-label={index > 0 && !pending ? "Back" : "Close"}
          >
            {index > 0 && !pending ? <ArrowLeft size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold text-ink-primary">Add a car</p>
            <p className="text-xs text-ink-muted">
              Step {index + 1} of {NEW_VEHICLE_STEPS.length} · {step.label}
            </p>
          </div>
        </div>
      }
      headerClassName="!px-4 !py-3"
      footer={
        <div className="space-y-3 bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {NEW_VEHICLE_STEPS.map((s, i) => (
              <span
                key={s.id}
                className={`h-1 flex-1 rounded-full transition-colors ${i <= index ? "bg-primary" : "bg-surface-border"}`}
              />
            ))}
          </div>
          <Button
            onClick={next}
            loading={form.loading}
            fullWidth
            icon={last ? Check : undefined}
            className="h-12 text-base"
          >
            {last ? (pending ? "Finish adding the car" : "Add car to fleet") : "Next"}
          </Button>
        </div>
      }
    >
      <div ref={bodyRef} className="space-y-5 px-4 pb-8 pt-5">
        <SectionHeading title={text.title} description={text.description} />
        <StepBody stepId={step.id} form={form} />
        <DraftNotice form={form} />
      </div>
    </Modal>
  );
}
