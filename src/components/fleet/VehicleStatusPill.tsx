// src/components/fleet/VehicleStatusPill.tsx
"use client";

import {
  Clock,
  CheckCircle,
  Wrench,
  Archive,
  Car,
} from "@phosphor-icons/react/ssr";
import type { VehicleStatus } from "@/lib/types";
import StatusPill from "@/components/ui/StatusPill";

const statusIcons: Record<VehicleStatus, typeof CheckCircle> = {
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

const statusStyles: Record<VehicleStatus, { bg: string; text: string }> = {
  pending_activation: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  available: { bg: "bg-[var(--color-primary-muted)]", text: "text-[var(--color-primary-text)]" },
  rented: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  maintenance: { bg: "bg-[var(--color-warning-bg)]", text: "text-[var(--color-warning-text)]" },
  retired: { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" },
};

export default function VehicleStatusPill({ 
  status, 
  isArchived 
}: { 
  status: VehicleStatus;
  isArchived?: boolean;
}) {
  if (isArchived) {
    return (
      <StatusPill
        label="Archived"
        icon={Archive}
        className="bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]"
      />
    );
  }

  const Icon = statusIcons[status] || CheckCircle;
  const style = statusStyles[status] || statusStyles.available;
  const label = statusLabels[status] || status;

  return (
    <StatusPill
      label={label}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
