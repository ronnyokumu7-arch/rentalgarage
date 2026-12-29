// src/components/fleet/FleetTourSheet.tsx
"use client";

import { useState } from "react";
import { SlidersHorizontal } from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";

interface FleetTourSheetProps {
  isOpen: boolean;
  onClose: (remember?: boolean) => void;
}

const STEPS = [
  {
    title: "Add and activate vehicles",
    description:
      "Add a vehicle with its identity, rate, mileage, and service details. New vehicles stay Pending until activated.",
  },
  {
    title: "Keep availability up to date",
    description:
      "Use the vehicle status to see what is ready, rented, awaiting activation, or in maintenance. Send available vehicles to Maintenance when they need service, then reactivate them when ready.",
    icon: SlidersHorizontal,
  },
  {
    title: "Find and organize your fleet",
    description:
      "Search by make, model, or plate. Use filters to view a status or mileage due, and collections to group vehicles for quick access.",
  },
  {
    title: "Open a vehicle or its actions",
    description:
      "Open a vehicle (click or tap) to see its profile, bookings, and documents. Use the three-dot menu to edit details, update mileage, activate, send to maintenance, archive, or retire it.",
  },
];

export default function FleetTourSheet({ isOpen, onClose }: FleetTourSheetProps) {
  const [remember, setRemember] = useState(false);

  // The shared window: a sheet from the bottom on phones, a centred window on computers.
  return (
    <Modal
      open={isOpen}
      onClose={() => onClose(false)}
      title="How Fleet works"
      subtitle="Four things to know about your cars."
      size="md"
      footer={
        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 rounded-ui border-[var(--color-surface-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
            />
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">Don&apos;t show again</span>
          </label>
          <Button onClick={() => onClose(remember)}>Got it</Button>
        </div>
      }
    >
      <ol className="space-y-5">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[var(--color-primary-subtle)] text-[var(--color-primary-text)] flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                {i + 1}
              </div>
              <div>
                <h4 className="text-sm font-bold text-[var(--color-ink)] mb-1 flex items-center gap-2">
                  {step.title}
                  {Icon && <Icon size={14} className="text-[var(--color-primary)]" aria-hidden="true" />}
                </h4>
                <p className="text-xs sm:text-sm text-[var(--color-ink-muted)] leading-relaxed">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}
