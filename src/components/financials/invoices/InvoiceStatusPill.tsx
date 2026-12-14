// src/components/financials/invoices/InvoiceStatusPill.tsx
"use client";

import {
  CheckCircle as CheckCircle2,
  Money as Banknote,
  PaperPlaneTilt as Send,
  PencilLine as PenLine,
  WarningCircle as AlertCircle,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";
import type { InvoiceStatus } from "@/lib/types";

const statusIcons: Record<InvoiceStatus, Icon> = {
  draft: PenLine,
  sent: Send,
  partially_paid: Banknote,
  paid: CheckCircle2,
  overdue: AlertCircle,
  void: XCircle,
};

const statusLabels: Record<InvoiceStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  partially_paid: "Partially Paid",
  paid: "Paid",
  overdue: "Overdue",
  void: "Void",
};

const statusStyles: Record<InvoiceStatus, { bg: string; text: string }> = {
  draft: { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" },
  sent: { bg: "bg-[var(--color-primary-muted)]", text: "text-[var(--color-primary-text)]" },
  partially_paid: { bg: "bg-[var(--color-warning-bg)]", text: "text-[var(--color-warning-text)]" },
  paid: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  overdue: { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" },
  void: { bg: "bg-[var(--color-surface-hover)]", text: "text-[var(--color-ink-muted)]" },
};

interface InvoiceStatusPillProps {
  status: InvoiceStatus;
  /** Optional display override — used for the dynamic partially-paid label, e.g. "Paid: KES 12,000". */
  labelOverride?: string;
}

export default function InvoiceStatusPill({ status, labelOverride }: InvoiceStatusPillProps) {
  const Icon = statusIcons[status] || PenLine;
  const style = statusStyles[status] || statusStyles.draft;
  const label = labelOverride ?? (statusLabels[status] || status);

  return (
    <StatusPill
      label={label}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
