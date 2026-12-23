// src/components/partner-contract/ClauseChangeCard.tsx
// One suggested change: who asked and why, old next to new, the answer, and (agency) what to do with it.
import type { ReactNode } from "react";
import StatusBadge from "@/components/ui/StatusBadge";
import { ACTION_LABEL, changeStatus, changeSubject } from "@/lib/partner-contract/changes";
import type { ClauseChange } from "@/lib/partner-contract/types";
import ClauseDiff from "./ClauseDiff";

interface Props {
  change: ClauseChange;
  side: "agency" | "partner";
  partnerName: string;
  agencyName: string;
  /** Agency: the buttons to answer it. */
  children?: ReactNode;
}

export default function ClauseChangeCard({ change, side, partnerName, agencyName, children }: Props) {
  const status = changeStatus(change, side);
  const mine = (change.proposed_by === "partner") === (side === "partner");
  const who = change.proposed_by === "partner" ? (mine ? "You" : partnerName) : mine ? "You" : agencyName;
  const verb = change.proposed_by === "agency" ? "changed this" : "suggested this";
  return (
    <article className="space-y-3 rounded-ui border border-surface-border bg-surface p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            {ACTION_LABEL[change.action]}
          </p>
          <h4 className="truncate text-sm font-bold text-ink-primary">{changeSubject(change)}</h4>
        </div>
        <StatusBadge label={status.label} tone={status.tone} dot={false} />
      </header>
      <ClauseDiff
        action={change.action}
        oldTitle={change.old_title}
        oldContent={change.old_content}
        newTitle={change.new_title}
        newContent={change.new_content}
      />
      <p className="text-xs text-ink-muted">
        <span className="font-semibold text-ink-secondary">{who}</span> {verb}
        {change.reason ? <>: “{change.reason}”</> : "."}
      </p>
      {change.answer &&
        (change.status === "declined" || change.status === "countered" || change.status === "accepted") && (
          <p className="rounded-ui bg-surface-hover px-3 py-2 text-xs text-ink-secondary">
            <span className="font-semibold">{side === "agency" ? "Your answer" : agencyName}:</span> {change.answer}
          </p>
        )}
      {children && <div className="flex flex-wrap gap-2 pt-1">{children}</div>}
    </article>
  );
}
