// src/components/client/ClientStatusPill.tsx
"use client";

import {
  CheckCircle,
  Clock,
  Prohibit,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

type ClientStatus = "active" | "pending" | "suspended" | "inactive";

const statusIcons: Record<ClientStatus, Icon> = {
  active: CheckCircle,
  pending: Clock,
  suspended: Prohibit,
  inactive: XCircle,
};

const statusLabels: Record<ClientStatus, string> = {
  active: "Active",
  pending: "Pending",
  suspended: "Suspended",
  inactive: "Inactive",
};

// ✅ Text color only — no bg, no border, no pill chrome
const statusTextColors: Record<ClientStatus, string> = {
  active: "text-emerald-600 dark:text-emerald-400",
  pending: "text-amber-600 dark:text-amber-400",
  suspended: "text-red-600 dark:text-red-400",
  inactive: "text-gray-600 dark:text-gray-400",
};

export default function ClientStatusPill({ status }: { status: ClientStatus }) {
  const Icon = statusIcons[status] || XCircle;
  const color = statusTextColors[status] || statusTextColors.inactive;
  const label = statusLabels[status] || status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${color}`}>
      <Icon size={12} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}
