// src/components/investor/InvestorStatusPill.tsx
"use client";

import { CheckCircle, Clock } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

type InvestorStatus = "active" | "pending";

const statusIcons: Record<InvestorStatus, Icon> = {
  active: CheckCircle,
  pending: Clock,
};

const statusLabels: Record<InvestorStatus, string> = {
  active: "Active",
  pending: "Pending",
};

// ✅ Text color only — no bg, no border, no pill chrome
const statusTextColors: Record<InvestorStatus, string> = {
  active: "text-[var(--color-success-text)]",
  pending: "text-amber-600 dark:text-amber-400",
};

export default function InvestorStatusPill({ status }: { status: InvestorStatus }) {
  const Icon = statusIcons[status] || CheckCircle;
  const color = statusTextColors[status] || statusTextColors.active;
  const label = statusLabels[status] || status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${color}`}>
      <Icon size={12} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}
