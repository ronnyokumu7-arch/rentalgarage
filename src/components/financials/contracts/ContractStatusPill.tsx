// src/components/financials/contracts/ContractStatusPill.tsx
"use client";

import {
  CheckCircle as CheckCircle2,
  PaperPlaneTilt as Send,
  PencilLine as PenLine,
  Prohibit as Ban,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";
import type { ContractStatus } from "@/lib/types";

const statusIcons: Record<ContractStatus, Icon> = {
  draft: PenLine,
  sent: Send,
  signed: CheckCircle2,
  void: Ban,
};

const statusLabels: Record<ContractStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  signed: "Signed",
  void: "Void",
};

const statusStyles: Record<ContractStatus, { bg: string; text: string }> = {
  draft: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  sent: { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400" },
  signed: { bg: "bg-[var(--color-success-bg)]", text: "text-[var(--color-success-text)]" },
  void: { bg: "bg-[var(--color-danger-bg)]", text: "text-[var(--color-danger-text)]" },
};

export default function ContractStatusPill({ status }: { status: ContractStatus }) {
  const Icon = statusIcons[status] || PenLine;
  const style = statusStyles[status] || statusStyles.draft;
  const label = statusLabels[status] || status;

  return (
    <StatusPill
      label={label}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
