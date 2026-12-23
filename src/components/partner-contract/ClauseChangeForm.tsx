// src/components/partner-contract/ClauseChangeForm.tsx
// Write new wording for a section, a new section, or why a section should go. Used by both sides.
"use client";

import { useState, type FormEvent } from "react";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import Spinner from "@/components/ui/Spinner";
import type { ClauseChangeAction } from "@/lib/partner-contract/types";

export interface ClauseChangeValues {
  title: string;
  content: string;
  reason: string;
}

interface Props {
  mode: ClauseChangeAction;
  initial?: Partial<ClauseChangeValues>;
  reasonLabel: string;
  reasonHint?: string;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (values: ClauseChangeValues) => unknown;
  onCancel: () => void;
}

const MAX_TITLE = 200;
const MAX_CONTENT = 5000;

export default function ClauseChangeForm({
  mode,
  initial,
  reasonLabel,
  reasonHint,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [reason, setReason] = useState(initial?.reason ?? "");
  const unchanged =
    mode === "edit" &&
    title.trim() === (initial?.title ?? "").trim() &&
    content.trim() === (initial?.content ?? "").trim();
  const ok = mode === "remove" || (title.trim() !== "" && content.trim() !== "" && !unchanged);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (ok) void onSubmit({ title: title.trim(), content: content.trim(), reason: reason.trim() });
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-ui border border-primary-muted bg-surface p-4 sm:p-5">
      {mode !== "remove" && (
        <>
          <TextField
            label="Section title"
            value={title}
            maxLength={MAX_TITLE}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus={mode === "add"}
          />
          <TextAreaField
            label="Wording"
            rows={6}
            maxLength={MAX_CONTENT}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            hint={
              unchanged
                ? "Change the wording to suggest something new."
                : "Simple English: short sentences, one idea each."
            }
            autoFocus={mode === "edit"}
          />
        </>
      )}
      <TextAreaField
        label={reasonLabel}
        rows={2}
        maxLength={1000}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        hint={reasonHint}
        autoFocus={mode === "remove"}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-ui border border-surface-border px-4 py-2 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!ok || busy}
          className="btn-primary flex items-center gap-2 rounded-ui px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy && <Spinner size="sm" color="white" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
