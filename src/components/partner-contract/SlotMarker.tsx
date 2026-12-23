// src/components/partner-contract/SlotMarker.tsx
// Under a section: what has been suggested or changed for it, with a way to take it back.
import { ArrowCounterClockwise, PencilSimpleLine, Trash } from "@phosphor-icons/react";
import Spinner from "@/components/ui/Spinner";
import type { ClauseChangeAction } from "@/lib/partner-contract/types";

interface Props {
  action: ClauseChangeAction;
  label: string;
  newTitle?: string | null;
  newContent?: string | null;
  undoLabel: string;
  busy?: boolean;
  onUndo: () => void;
}

export default function SlotMarker({ action, label, newTitle, newContent, undoLabel, busy, onUndo }: Props) {
  const removing = action === "remove";
  return (
    <div
      className={`rounded-ui border px-4 py-3 ${removing ? "border-danger-border bg-danger-bg" : "border-primary-muted bg-primary-subtle"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className={`flex items-center gap-1.5 text-xs font-bold ${removing ? "text-danger-text" : "text-primary"}`}>
          {removing ? <Trash size={14} aria-hidden="true" /> : <PencilSimpleLine size={14} aria-hidden="true" />}
          {label}
        </p>
        <button
          type="button"
          onClick={onUndo}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-ui px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface hover:text-ink-primary disabled:opacity-50"
        >
          {busy ? <Spinner size="sm" /> : <ArrowCounterClockwise size={13} aria-hidden="true" />}
          {undoLabel}
        </button>
      </div>
      {!removing && (newTitle || newContent) && (
        <div className="mt-2 text-sm text-ink-primary">
          {newTitle && <p className="font-bold">{newTitle}</p>}
          {newContent && <p className="mt-0.5 whitespace-pre-line leading-relaxed">{newContent}</p>}
        </div>
      )}
    </div>
  );
}
