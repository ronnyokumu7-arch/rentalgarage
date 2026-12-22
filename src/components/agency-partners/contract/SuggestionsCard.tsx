// src/components/agency-partners/contract/SuggestionsCard.tsx
// The partner's suggested wording changes and the agency's answers: accept, decline (saying why),
// or reply with its own wording. Also the agency's own changes for this partner, until they're sent.
"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowCounterClockwise, Check, ChatsCircle, PencilSimpleLine, X } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import TextAreaField from "@/components/forms/TextAreaField";
import ClauseChangeCard from "@/components/partner-contract/ClauseChangeCard";
import ClauseChangeForm, { type ClauseChangeValues } from "@/components/partner-contract/ClauseChangeForm";
import SectionCard from "@/components/ui/SectionCard";
import { plural } from "@/lib/partner-contract/changes";
import type { ClauseChange } from "@/lib/partner-contract/types";

interface Props {
  partnerName: string;
  agencyName: string;
  signed: boolean;
  open: ClauseChange[];
  answered: ClauseChange[];
  settled: ClauseChange[];
  busy: boolean;
  error: string | null;
  onAccept: (c: ClauseChange) => unknown;
  onDecline: (c: ClauseChange, reason: string) => Promise<unknown>;
  onReply: (c: ClauseChange, values: ClauseChangeValues) => Promise<unknown>;
  onUndo: (c: ClauseChange) => unknown;
}

const small =
  "inline-flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50";

function DeclineForm({ busy, onSend, onCancel }: { busy: boolean; onSend: (reason: string) => unknown; onCancel: () => void }) {
  const [reason, setReason] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (reason.trim().length >= 3) void onSend(reason.trim());
  };
  return (
    <form onSubmit={submit} className="w-full space-y-3">
      <TextAreaField label="Why not?" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} hint="The partner sees this." autoFocus />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={small}>
          Cancel
        </button>
        <button type="submit" disabled={busy || reason.trim().length < 3} className="btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
          Decline
        </button>
      </div>
    </form>
  );
}

export default function SuggestionsCard(p: Props) {
  const [mode, setMode] = useState<{ id: number; kind: "decline" | "reply" } | null>(null);
  const card = (c: ClauseChange, children?: ReactNode) => (
    <ClauseChangeCard key={c.id} change={c} side="agency" partnerName={p.partnerName} agencyName={p.agencyName}>
      {children}
    </ClauseChangeCard>
  );
  const undo = (c: ClauseChange) => (
    <button type="button" disabled={p.busy} onClick={() => void p.onUndo(c)} className={small}>
      <ArrowCounterClockwise size={14} aria-hidden="true" />
      Undo
    </button>
  );

  if (p.open.length + p.answered.length + p.settled.length === 0) return null;
  const nextStep = p.signed ? "the next add-on" : "the next version you send";

  return (
    <SectionCard
      title="Wording changes"
      subtitle={
        p.open.length > 0
          ? `${p.partnerName} suggested ${plural(p.open.length, "change", "changes")}. Answer each one.`
          : `Accepted changes and your own go into ${nextStep}.`
      }
      icon={ChatsCircle}
    >
      <div className="space-y-4">
        {p.error && <FormAlert tone="error">{p.error}</FormAlert>}
        {p.open.map((c) =>
          card(
            c,
            mode?.id === c.id && mode.kind === "decline" ? (
              <DeclineForm
                busy={p.busy}
                onCancel={() => setMode(null)}
                onSend={async (reason) => {
                  if (await p.onDecline(c, reason)) setMode(null);
                }}
              />
            ) : mode?.id === c.id && mode.kind === "reply" ? (
              <div className="w-full">
                <ClauseChangeForm
                  mode={c.action === "add" ? "add" : "edit"}
                  initial={{
                    title: c.new_title ?? c.old_title ?? "",
                    content: c.new_content ?? c.old_content ?? "",
                  }}
                  reasonLabel="A note for the partner (optional)"
                  submitLabel="Reply with this wording"
                  busy={p.busy}
                  onCancel={() => setMode(null)}
                  onSubmit={async (values) => {
                    if (await p.onReply(c, values)) setMode(null);
                  }}
                />
              </div>
            ) : (
              <>
                <button type="button" disabled={p.busy} onClick={() => void p.onAccept(c)} className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                  <Check size={14} weight="bold" aria-hidden="true" />
                  Accept
                </button>
                <button type="button" disabled={p.busy} onClick={() => setMode({ id: c.id, kind: "reply" })} className={small}>
                  <PencilSimpleLine size={14} aria-hidden="true" />
                  Reply with my wording
                </button>
                <button type="button" disabled={p.busy} onClick={() => setMode({ id: c.id, kind: "decline" })} className={small}>
                  <X size={14} aria-hidden="true" />
                  Decline
                </button>
              </>
            ),
          ),
        )}
        {p.answered.map((c) => card(c, c.status === "countered" ? undefined : undo(c)))}
        {p.settled.length > 0 && (
          <details className="group rounded-2xl border border-surface-border">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-ink-secondary">
              Earlier changes ({p.settled.length})
            </summary>
            <div className="space-y-3 border-t border-surface-border p-4">{p.settled.map((c) => card(c))}</div>
          </details>
        )}
      </div>
    </SectionCard>
  );
}
