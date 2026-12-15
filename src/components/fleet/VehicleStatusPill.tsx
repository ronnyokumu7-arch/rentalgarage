// src/components/fleet/VehicleStatusPill.tsx
"use client";

import {
  Clock,
  CheckCircle,
  Wrench,
  Archive,
  Car,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { VehicleStatus } from "@/lib/types";

const statusIcons: Record<VehicleStatus, Icon> = {
  pending_activation: Clock,
  available: CheckCircle,
  rented: Car,
  maintenance: Wrench,
  retired: Archive,
};

const statusLabels: Record<VehicleStatus, string> = {
  pending_activation: "Pending",
  available: "Available",
  rented: "Rented",
  maintenance: "Maintenance",
  retired: "Retired",
};

// ✅ Text color only — no bg, no border, no pill chrome
const statusTextColors: Record<VehicleStatus, string> = {
  pending_activation: "text-amber-600 dark:text-amber-400",
  available: "text-[var(--color-primary-text)]",
  rented: "text-[var(--color-success-text)]",
  maintenance: "text-[var(--color-warning-text)]",
  retired: "text-[var(--color-ink-muted)]",
};

export default function VehicleStatusPill({
  status,
  isArchived,
}: {
  status: VehicleStatus;
  isArchived?: boolean;
}) {
  if (isArchived) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
        <Archive size={12} weight="bold" aria-hidden="true" />
        Archived
      </span>
    );
  }

  const Icon = statusIcons[status] || CheckCircle;
  const color = statusTextColors[status] || statusTextColors.available;
  const label = statusLabels[status] || status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${color}`}>
      <Icon size={12} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}
