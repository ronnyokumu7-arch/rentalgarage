// src/components/agency-partners/contract/ClauseEditor.tsx
// One clause of the contract wording: edit it, switch it off, move it, or put the standard wording back.
"use client";

import { ArrowCounterClockwise, ArrowDown, ArrowUp, Trash } from "@phosphor-icons/react";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import ToggleSwitch from "@/components/forms/ToggleSwitch";
import StatusBadge from "@/components/ui/StatusBadge";
import type { DraftClause } from "@/hooks/agency-partners/useContractWording";

interface Props {
  clause: DraftClause;
  number: number | null;
  isFirst: boolean;
  isLast: boolean;
  isStandard: boolean;
  onChange: (change: Partial<DraftClause>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
  onRestore: () => void;
}

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-ui text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:opacity-30 disabled:hover:bg-transparent";

export default function ClauseEditor({
  clause,
  number,
  isFirst,
  isLast,
  isStandard,
  onChange,
  onMove,
  onRemove,
  onRestore,
}: Props) {
  const off = !clause.is_active;
  return (
    <li
      className={`rounded-ui border border-surface-border bg-surface p-5 transition-opacity sm:p-6 ${off ? "opacity-60" : ""}`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-hover text-xs font-bold tabular-nums text-ink-secondary">
          {number ?? "–"}
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {clause.key === null ? (
            <StatusBadge label="Your clause" tone="brand" size="sm" dot={false} />
          ) : isStandard ? (
            <StatusBadge label="Standard wording" tone="neutral" size="sm" dot={false} />
          ) : (
            <StatusBadge label="Edited" tone="info" size="sm" dot={false} />
          )}
          {clause.applies_to === "daily" && (
            <StatusBadge label="Only with daily-rate cars" tone="neutral" size="sm" dot={false} />
          )}
          {clause.applies_to === "monthly" && (
            <StatusBadge label="Only with monthly-rate cars" tone="neutral" size="sm" dot={false} />
          )}
          {off && <StatusBadge label="Left out" tone="warning" size="sm" dot={false} />}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={isFirst}
            aria-label="Move up"
            className={iconButton}
          >
            <ArrowUp size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={isLast}
            aria-label="Move down"
            className={iconButton}
          >
            <ArrowDown size={16} aria-hidden="true" />
          </button>
          {clause.key !== null && !isStandard && (
            <button
              type="button"
              onClick={onRestore}
              aria-label="Put the standard wording back"
              title="Put the standard wording back"
              className={iconButton}
            >
              <ArrowCounterClockwise size={16} aria-hidden="true" />
            </button>
          )}
          {clause.key === null && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="Delete this clause"
              className={`${iconButton} hover:text-danger-text`}
            >
              <Trash size={16} aria-hidden="true" />
            </button>
          )}
          <span className="ml-2">
            <ToggleSwitch
              checked={clause.is_active}
              onChange={(on) => onChange({ is_active: on })}
              label="Include this clause"
            />
          </span>
        </div>
      </div>
      <div className="space-y-4">
        <TextField
          label="Heading"
          value={clause.title}
          maxLength={200}
          onChange={(e) => onChange({ title: e.target.value })}
          error={clause.title.trim().length < 2 ? "Add a heading" : undefined}
        />
        <TextAreaField
          label="Wording"
          rows={4}
          value={clause.content}
          maxLength={5000}
          onChange={(e) => onChange({ content: e.target.value })}
          error={clause.content.trim().length < 10 ? "Write at least a short sentence" : undefined}
          hint="Short sentences, one idea each. Plain words read best."
        />
      </div>
    </li>
  );
}
