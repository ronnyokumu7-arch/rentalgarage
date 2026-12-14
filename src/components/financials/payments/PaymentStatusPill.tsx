// src/components/financials/payments/PaymentStatusPill.tsx
"use client";

import {
  CheckCircle as CheckCircle2,
  Clock,
  Prohibit as Ban,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";
import type { PaymentStatus } from "@/lib/types";

const statusIcons: Record<PaymentStatus, Icon> = {
  completed: CheckCircle2,
  failed: XCircle,
  pending: Clock,
  void: Ban,
};

const statusLabels: Record<PaymentStatus, string> = {
  completed: "Completed",
  failed: "Failed",
  pending: "Confirm Payment",
  void: "Void",
};

const statusStyles: Record<PaymentStatus, { bg: string; text: string }> = {
  completed: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  failed: { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" },
  pending: { bg: "bg-[var(--color-warning-bg)]", text: "text-[var(--color-warning-text)]" },
  void: { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" },
};

export default function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const Icon = statusIcons[status] || Clock;
  const style = statusStyles[status] || statusStyles.void;
  const label = statusLabels[status] || status;

  return (
    <StatusPill
      label={label}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
