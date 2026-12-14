// src/components/drivers/DriverStatusPill.tsx
"use client";

import {
  CheckCircle,
  Car,
  Clock,
  Prohibit,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";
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

const statusStyles: Record<DriverStatus, { bg: string; text: string }> = {
  available: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  on_trip: { bg: "bg-[var(--color-primary-muted)]", text: "text-[var(--color-primary-text)]" },
  on_leave: { bg: "bg-[var(--color-warning-bg)]", text: "text-[var(--color-warning-text)]" },
  suspended: { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" },
};

export default function DriverStatusPill({ status }: { status: DriverStatus }) {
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
