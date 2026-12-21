// src/components/partner/contract/AskChangesForm.tsx
// Instead of signing: tell the agency what should change.
"use client";

import { useState, type FormEvent } from "react";
import { ChatText } from "@phosphor-icons/react";
import TextAreaField from "@/components/forms/TextAreaField";
import Spinner from "@/components/ui/Spinner";

interface Props {
  agencyName: string;
  sending: boolean;
  onSend: (note: string) => Promise<unknown>;
  onBack: () => void;
}

export default function AskChangesForm({ agencyName, sending, onSend, onBack }: Props) {
  const [note, setNote] = useState("");
  const ok = note.trim().length >= 5;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (ok) await onSend(note.trim());
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <TextAreaField
        label="What should change?"
        rows={4}
        maxLength={1000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. Please list my second car, and make payday the 5th."
        hint={`${agencyName} reads this and sends you an updated contract.`}
        autoFocus
      />
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={!ok || sending}
          className="btn-primary flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? <Spinner size="sm" color="white" /> : <ChatText size={16} weight="bold" aria-hidden="true" />}
          Send
        </button>
      </div>
    </form>
  );
}
