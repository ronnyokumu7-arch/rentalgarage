// src/components/drivers/DriverStatusPill.tsx
"use client";

import {
  CheckCircle,
  Car,
  Clock,
  Prohibit,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { DriverStatus } from "@/lib/types";

const statusIcons: Record<DriverStatus, Icon> = {
  available: CheckCircle,
  on_trip: Car,
  on_leave: Clock,
  suspended: Prohibit,
};

const statusLabels: Record<DriverStatus, string> = {
  available: "Available",
  on_trip: "On Trip",
  on_leave: "On Leave",
  suspended: "Suspended",
};

// ✅ Text color only — no bg, no border, no pill chrome
const statusTextColors: Record<DriverStatus, string> = {
  available: "text-[var(--color-success-text)]",
  on_trip: "text-[var(--color-primary-text)]",
  on_leave: "text-[var(--color-warning-text)]",
  suspended: "text-[var(--color-danger-text)]",
};

export default function DriverStatusPill({ status }: { status: DriverStatus }) {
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
