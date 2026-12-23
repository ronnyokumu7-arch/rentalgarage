// src/components/my-profile/EditableFact.tsx
// A profile row the person can add or change themself; the dialog opens on demand.
"use client";

import { useState, type ReactNode } from "react";
import { PencilSimple, Plus } from "@phosphor-icons/react";

interface EditableFactProps {
  label: string;
  value: string | null;
  /** Renders the edit dialog; call close() when it's done. */
  dialog: (close: () => void) => ReactNode;
}

export default function EditableFact({ label, value, dialog }: EditableFactProps) {
  const [editing, setEditing] = useState(false);
  const ActionIcon = value ? PencilSimple : Plus;
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-ink-muted">{label}</dt>
      <dd className="flex min-w-0 items-center gap-3">
        <span
          className={`truncate text-sm ${value ? "font-semibold text-ink-primary" : "text-ink-muted"}`}
          title={value ?? undefined}
        >
          {value ?? "Not added"}
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`${value ? "Change" : "Add"} ${label.toLowerCase()}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-ui px-2 py-1 text-xs font-semibold text-primary hover:bg-primary-subtle"
        >
          <ActionIcon size={12} weight="bold" aria-hidden="true" />
          {value ? "Change" : "Add"}
        </button>
      </dd>
      {editing && dialog(() => setEditing(false))}
    </div>
  );
}
