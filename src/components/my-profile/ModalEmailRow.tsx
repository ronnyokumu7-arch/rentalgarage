// src/components/my-profile/ModalEmailRow.tsx
// Inside an "Edit your details" window: the sign-in email, changed through its own
// code/link step rather than saved with the other fields.
"use client";

import { EnvelopeSimple } from "@phosphor-icons/react";

export default function ModalEmailRow({
  email,
  note,
  onChange,
}: {
  email: string;
  note: string;
  onChange: () => void;
}) {
  return (
    <div className="rounded-ui border border-surface-border bg-surface-hover p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <EnvelopeSimple size={18} className="shrink-0 text-ink-muted" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Sign-in email</p>
            <p className="truncate text-sm font-semibold text-ink-primary" title={email}>
              {email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onChange}
          className="shrink-0 rounded-ui px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary-subtle"
        >
          Change email
        </button>
      </div>
      <p className="mt-2 text-xs text-ink-subtle">{note}</p>
    </div>
  );
}
