// src/components/client-profile/ClientConfirmModals.tsx
// Second looks for suspending and archiving a client, and the emailed portal invite (sent again by WhatsApp, SMS or Copy link).
"use client";

import { useState } from "react";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import type { ClientActions } from "@/hooks/client-profile/useClientActions";
import Modal from "@/components/ui/Modal";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";

export default function ClientConfirmModals({ name, actions }: { name: string; actions: ClientActions }) {
  const [reason, setReason] = useState("");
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
      <Modal
        open
        onClose={close}
        title="Portal invite sent"
        subtitle="We emailed them a link to choose a password. It works for 48 hours. You can also send it yourself."
        size="sm"
      >
        {link ? (
          <ShareLinkButtons
            url={link}
            text="Set your password for the client portal here:"
            note="The link expires in 48 hours."
            sms
          />
        ) : (
          <p className="py-4 text-center text-sm text-ink-muted">Making the link…</p>
        )}
      </Modal>
    );
  }

  return null;
}
