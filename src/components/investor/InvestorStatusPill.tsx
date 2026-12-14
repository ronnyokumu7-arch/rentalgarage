// src/components/investor/InvestorStatusPill.tsx
"use client";

import { CheckCircle, Clock } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";

type InvestorStatus = "active" | "pending";

const statusIcons: Record<InvestorStatus, Icon> = {
  active: CheckCircle,
  pending: Clock,
};

const statusLabels: Record<InvestorStatus, string> = {
  active: "Active",
  pending: "Pending",
};

const statusStyles: Record<InvestorStatus, { bg: string; text: string }> = {
  active: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  pending: { bg: "bg-status-pending", text: "text-status-pending" },
};

export default function InvestorStatusPill({ status }: { status: InvestorStatus }) {
  const Icon = statusIcons[status] || CheckCircle;
  const style = statusStyles[status] || statusStyles.active;
  const label = statusLabels[status] || status;

  return (
    <StatusPill
      label={label}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
