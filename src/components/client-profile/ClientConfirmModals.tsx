// src/components/client-profile/ClientConfirmModals.tsx
// Second looks for suspending and archiving a client, and the emailed portal invite (link can be copied).
"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import type { ClientActions } from "@/hooks/client-profile/useClientActions";
import { copyText } from "@/lib/utils/clipboard";

export default function ClientConfirmModals({ name, actions }: { name: string; actions: ClientActions }) {
  const [reason, setReason] = useState("");
  const [copied, setCopied] = useState(false);
  const close = () => actions.confirm(null);

  if (actions.confirming === "suspend") {
    return (
      <FormModal
        open
        onClose={close}
        tone="danger"
        title={`Suspend ${name}?`}
        subtitle="They can't be booked until you reactivate them. Their bookings and documents stay as they are."
        submitLabel="Suspend client"
        submittingLabel="Suspending…"
        submitting={actions.busy}
        onSubmit={() => void actions.suspend(reason)}
      >
        <TextAreaField
          label="Reason (optional)"
          rows={3}
          maxLength={500}
          placeholder="e.g. Car returned damaged"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          hint="Only your team sees this."
        />
      </FormModal>
    );
  }

  if (actions.confirming === "archive") {
    return (
      <FormModal
        open
        onClose={close}
        tone="danger"
        title={`Archive ${name}?`}
        subtitle="They leave your client list. You can restore them from Archived clients."
        submitLabel="Archive client"
        submittingLabel="Archiving…"
        submitting={actions.busy}
        onSubmit={() => void actions.archive()}
      >
        <p className="text-sm text-ink-secondary">Their bookings, invoices and documents are kept.</p>
      </FormModal>
    );
  }

  if (actions.confirming === "invite") {
    const link = actions.inviteLink;
    return (
      <FormModal
        open
        onClose={close}
        title="Portal invite sent"
        subtitle="We emailed them a link to choose a password. It works for 48 hours. You can also copy it and send it yourself."
        submitLabel={copied ? "Copied" : "Copy link"}
        submitting={!link}
        submittingLabel="Making the link…"
        onSubmit={() => {
          if (!link) return;
          void copyText(link);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        <div className="flex items-start gap-2 rounded-ui border border-surface-border bg-surface-sunken p-3">
          {copied ? (
            <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />
          ) : (
            <Copy size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-subtle" />
          )}
          <p className="min-w-0 break-all font-mono text-xs text-ink-primary">{link ?? "Making the link…"}</p>
        </div>
      </FormModal>
    );
  }

  return null;
}
