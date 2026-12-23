// src/components/partner/contract/SuggestionDraftPanel.tsx
// Beside the contract while the partner suggests changes: what they've written so far, a note, Send.
"use client";

import { useState } from "react";
import { PaperPlaneTilt, PencilSimpleLine, X } from "@phosphor-icons/react";
import TextAreaField from "@/components/forms/TextAreaField";
import PortalCard from "@/components/partner/shared/PortalCard";
import Spinner from "@/components/ui/Spinner";
import type { DraftChange } from "@/hooks/partner/portal/useSuggestionDraft";
import { ACTION_LABEL, plural } from "@/lib/partner-contract/changes";

interface Props {
  agencyName: string;
  drafts: DraftChange[];
  /** Before signing a note can go with them; after signing only wording changes. */
  withNote: boolean;
  sending: boolean;
  onRemove: (key: string) => void;
  onSend: (note: string) => unknown;
  onStop: () => void;
}

export default function SuggestionDraftPanel({
  agencyName,
  drafts,
  withNote,
  sending,
  onRemove,
  onSend,
  onStop,
}: Props) {
  const [note, setNote] = useState("");
  const canSend = drafts.length > 0 || (withNote && note.trim().length >= 5);
  return (
    <PortalCard
      icon={PencilSimpleLine}
      title="Suggest changes"
      description="Use the buttons under each section of the contract, or add a new section at the end."
    >
      <div className="space-y-5">
        {drafts.length === 0 ? (
          <p className="rounded-ui border border-dashed border-surface-border px-4 py-5 text-center text-sm text-ink-muted">
            Nothing suggested yet.
          </p>
        ) : (
          <ul className="divide-y divide-surface-border overflow-hidden rounded-ui border border-surface-border">
            {drafts.map((d) => (
              <li key={d.key} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    {ACTION_LABEL[d.action]}
                  </p>
                  <p className="truncate text-sm font-semibold text-ink-primary">
                    {d.action === "add" ? d.title : d.old_title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(d.key)}
                  aria-label="Remove this suggestion"
                  className="rounded-ui p-1.5 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-danger-text"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {withNote && (
          <TextAreaField
            label="Anything else? (optional)"
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Please list my second car, and make payday the 5th."
            hint="For things that aren't wording, like cars, rates or dates."
          />
        )}
        <p className="text-sm text-ink-secondary">
          {withNote
            ? `${agencyName} answers each suggestion and sends you a new version to sign.`
            : `${agencyName} answers each suggestion. Accepted ones come to you in an add-on to sign; until then the contract stays as signed.`}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onStop}
            className="rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSend || sending}
            onClick={() => void onSend(note.trim())}
            className="btn-primary flex items-center justify-center gap-2 rounded-ui px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? (
              <Spinner size="sm" color="white" />
            ) : (
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
            )}
            {drafts.length > 0 ? `Send ${plural(drafts.length, "suggestion", "suggestions")}` : "Send"}
          </button>
        </div>
      </div>
    </PortalCard>
  );
}
