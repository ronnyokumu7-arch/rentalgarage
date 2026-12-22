// src/components/financials/contracts/ContractStatusPill.tsx
"use client";

import {
  Clock,
  PaperPlaneTilt as Send,
  PencilLine as PenLine,
  Prohibit as Ban,
  Signature as FileSignature,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { ContractStatus } from "@/lib/types";

interface ContractStatusPillProps {
  status: ContractStatus;
  /** Client signed the main contract (Contract.signed_by_client). */
  signedByClient?: boolean;
  /** Handover second-signature timestamp (Contract.handover_signed_at). */
  handoverSignedAt?: string | null;
}

const statusIcons: Record<"draft" | "sent" | "void", Icon> = {
  draft: PenLine,
  sent: Send,
  void: Ban,
};

const statusLabels: Record<"draft" | "sent" | "void", string> = {
  draft: "Draft",
  sent: "Sent",
  void: "Void",
};

const statusTextColors: Record<"draft" | "sent" | "void", string> = {
  draft: "text-[var(--color-ink-muted)]",
  sent: "text-blue-600 dark:text-blue-400",
  void: "text-rose-600 dark:text-rose-400",
};

export default function ContractStatusPill({
  status,
  signedByClient,
  handoverSignedAt,
}: ContractStatusPillProps) {
  /* Signed — two sub-states: fully executed (emerald, signature icon) vs. pending (amber, clock icon) */
  if (status === "signed") {
    const allSigned = !!signedByClient && !!handoverSignedAt;

    if (allSigned) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
          <FileSignature size={12} weight="bold" aria-hidden="true" />
          Signed
        </span>
      );
    }

    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400"
        title="Handover signature pending"
      >
        <Clock size={12} weight="bold" aria-hidden="true" />
        Signed
      </span>
    );
  }

  /* Sent, and the client has signed the handover checklist but not yet the
     contract itself: show it so the agency can chase the missing step. */
  if (status === "sent" && handoverSignedAt) {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400"
        title="The client signed the handover checklist but hasn't signed the contract yet"
      >
        <Clock size={12} weight="bold" aria-hidden="true" />
        Partial
      </span>
    );
  }

  const Icon = statusIcons[status] || PenLine;
  const color = statusTextColors[status] || statusTextColors.draft;
  const label = statusLabels[status] || status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${color}`}>
      <Icon size={12} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}
