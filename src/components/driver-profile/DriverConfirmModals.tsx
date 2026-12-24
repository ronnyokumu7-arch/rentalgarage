// src/components/driver-profile/DriverConfirmModals.tsx
// Second looks for suspending and archiving a driver, and the verification link.
"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import type { DriverActions } from "@/hooks/driver-profile/useDriverActions";
import { copyText } from "@/lib/utils/clipboard";

export default function DriverConfirmModals({ name, actions }: { name: string; actions: DriverActions }) {
  const [copied, setCopied] = useState(false);
  const close = () => actions.confirm(null);

  if (actions.confirming === "suspend") {
    return (
      <FormModal
        open
        onClose={close}
        tone="danger"
        title={`Suspend ${name}?`}
        subtitle="They can't be assigned to trips until you make them available again."
        submitLabel="Suspend driver"
        submittingLabel="Suspending…"
        submitting={actions.busy}
        onSubmit={() => void actions.setStatus("suspended")}
      >
        <p className="text-sm text-ink-secondary">Trips they're already on stay as they are.</p>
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
        subtitle="They leave your driver list. You can restore them from this page."
        submitLabel="Archive driver"
        submittingLabel="Archiving…"
        submitting={actions.busy}
        onSubmit={() => void actions.archive()}
      >
        <p className="text-sm text-ink-secondary">Their trips and documents are kept.</p>
      </FormModal>
    );
  }

  if (actions.confirming === "link") {
    const link = actions.link;
    return (
      <FormModal
        open
        onClose={close}
        title="Verification link"
        subtitle="Send this to them on WhatsApp or SMS. They add their ID, licence and a selfie."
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
