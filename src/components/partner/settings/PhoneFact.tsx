// src/components/partner/settings/PhoneFact.tsx
// The phone row on the profile card: the partner can add or change it themself.
"use client";

import { useState } from "react";
import { PencilSimple, Plus } from "@phosphor-icons/react";
import PhoneModal from "@/components/partner/settings/PhoneModal";

export default function PhoneFact({ phone, agencyName }: { phone: string | null; agencyName?: string }) {
  const [editing, setEditing] = useState(false);
  const ActionIcon = phone ? PencilSimple : Plus;
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-ink-muted">Phone</dt>
      <dd className="flex min-w-0 items-center gap-3">
        <span className={`truncate text-sm ${phone ? "font-semibold text-ink-primary" : "text-ink-muted"}`} title={phone ?? undefined}>
          {phone ?? "Not added"}
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-primary-subtle"
        >
          <ActionIcon size={12} weight="bold" aria-hidden="true" />
          {phone ? "Change" : "Add"}
        </button>
      </dd>
      {editing && <PhoneModal agencyName={agencyName} onClose={() => setEditing(false)} />}
    </div>
  );
}
