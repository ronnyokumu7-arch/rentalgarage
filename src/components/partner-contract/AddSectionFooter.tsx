// src/components/partner-contract/AddSectionFooter.tsx
// After the last section while suggesting changes: add a new section.
"use client";

import { Plus } from "@phosphor-icons/react";
import ClauseChangeForm, { type ClauseChangeValues } from "./ClauseChangeForm";

interface Props {
  open: boolean;
  label: string;
  reasonLabel: string;
  busy?: boolean;
  onOpen: () => void;
  onCancel: () => void;
  onSave: (values: ClauseChangeValues) => unknown;
}

export default function AddSectionFooter({ open, label, reasonLabel, busy, onOpen, onCancel, onSave }: Props) {
  if (open) {
    return (
      <ClauseChangeForm
        mode="add"
        reasonLabel={reasonLabel}
        submitLabel={label}
        busy={busy}
        onSubmit={onSave}
        onCancel={onCancel}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center justify-center gap-2 rounded-ui border border-dashed border-surface-border-strong px-4 py-3 text-sm font-semibold text-ink-muted transition-colors hover:border-primary hover:text-primary"
    >
      <Plus size={16} weight="bold" aria-hidden="true" />
      {label}
    </button>
  );
}
