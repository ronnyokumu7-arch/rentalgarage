// src/components/client/ClientStatusPill.tsx
"use client";

import {
  CheckCircle,
  Clock,
  Prohibit,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";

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

const statusStyles: Record<ClientStatus, { bg: string; text: string }> = {
  active: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
  pending: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  suspended: { bg: "bg-red-500/10", text: "text-red-600 dark:text-red-400" },
  inactive: { bg: "bg-gray-500/10", text: "text-gray-600 dark:text-gray-400" },
};

export default function ClientStatusPill({ status }: { status: ClientStatus }) {
  const Icon = statusIcons[status] || XCircle;
  const style = statusStyles[status] || statusStyles.inactive;
  const label = statusLabels[status] || status;

  return (
    <StatusPill
      label={label}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
