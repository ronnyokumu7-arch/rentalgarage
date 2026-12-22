// src/components/agency-partners/contract/ClauseEditor.tsx
// One clause of the contract wording: edit it, switch it off, move it, or put the standard wording back.
"use client";

import { ArrowCounterClockwise, ArrowDown, ArrowUp, Trash } from "@phosphor-icons/react";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import ToggleSwitch from "@/components/forms/ToggleSwitch";
import Badge from "@/components/ui/Badge";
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
  "flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary disabled:opacity-30 disabled:hover:bg-transparent";

export default function ClauseEditor({ clause, number, isFirst, isLast, isStandard, onChange, onMove, onRemove, onRestore }: Props) {
  const off = !clause.is_active;
  return (
    <li className={`rounded-2xl border border-surface-border bg-surface p-5 transition-opacity sm:p-6 ${off ? "opacity-60" : ""}`}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-hover text-xs font-bold tabular-nums text-ink-secondary">
          {number ?? "–"}
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {clause.key === null ? (
            <Badge variant="accent" size="sm">Your clause</Badge>
          ) : isStandard ? (
            <Badge variant="neutral" size="sm">Standard wording</Badge>
          ) : (
            <Badge variant="info" size="sm">Edited</Badge>
          )}
          {clause.applies_to === "daily" && <Badge variant="neutral" size="sm">Only with daily-rate cars</Badge>}
          {clause.applies_to === "monthly" && <Badge variant="neutral" size="sm">Only with monthly-rate cars</Badge>}
          {off && <Badge variant="warning" size="sm">Left out</Badge>}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onMove(-1)} disabled={isFirst} aria-label="Move up" className={iconButton}>
            <ArrowUp size={16} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={isLast} aria-label="Move down" className={iconButton}>
            <ArrowDown size={16} aria-hidden="true" />
          </button>
          {clause.key !== null && !isStandard && (
            <button type="button" onClick={onRestore} aria-label="Put the standard wording back" title="Put the standard wording back" className={iconButton}>
              <ArrowCounterClockwise size={16} aria-hidden="true" />
            </button>
          )}
          {clause.key === null && (
            <button type="button" onClick={onRemove} aria-label="Delete this clause" className={`${iconButton} hover:text-danger-text`}>
              <Trash size={16} aria-hidden="true" />
            </button>
          )}
          <span className="ml-2">
            <ToggleSwitch checked={clause.is_active} onChange={(on) => onChange({ is_active: on })} label="Include this clause" />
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
