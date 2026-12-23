// src/components/partner-contract/ClauseSuggestSlot.tsx
// Under one section while suggesting changes: "New wording" / "Take out", or the editor for it,
// or what's already been drafted for it. Used by the partner portal and the agency dashboard.
"use client";

import { PencilSimpleLine, Trash } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { RefClause } from "@/lib/partner-contract/changes";
import ClauseChangeForm, { type ClauseChangeValues } from "./ClauseChangeForm";

export type SlotMode = "edit" | "remove";

interface Props {
  clause: RefClause;
  /** Which editor is open for this section, if any. */
  open: SlotMode | null;
  /** Something already drafted or saved for this section: shown instead of the buttons. */
  marker?: ReactNode;
  busy?: boolean;
  reasonLabel: string;
  reasonHint?: string;
  editLabel: string;
  removeLabel: string;
  onOpen: (mode: SlotMode) => void;
  onCancel: () => void;
  onSave: (mode: SlotMode, values: ClauseChangeValues) => unknown;
}

const ghost =
  "inline-flex items-center gap-1.5 rounded-ui px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-hover hover:text-primary";

export default function ClauseSuggestSlot(p: Props) {
  if (p.open) {
    return (
      <div className="mt-3">
        <ClauseChangeForm
          mode={p.open}
          initial={{ title: p.clause.title, content: p.clause.content }}
          reasonLabel={p.reasonLabel}
          reasonHint={p.reasonHint}
          submitLabel={p.open === "remove" ? p.removeLabel : p.editLabel}
          busy={p.busy}
          onSubmit={(values) => p.onSave(p.open as SlotMode, values)}
          onCancel={p.onCancel}
        />
      </div>
    );
  }
  if (p.marker) return <div className="mt-3">{p.marker}</div>;
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      <button type="button" className={ghost} onClick={() => p.onOpen("edit")}>
        <PencilSimpleLine size={14} aria-hidden="true" />
        {p.editLabel}
      </button>
      <button type="button" className={ghost} onClick={() => p.onOpen("remove")}>
        <Trash size={14} aria-hidden="true" />
        {p.removeLabel}
      </button>
    </div>
  );
}
