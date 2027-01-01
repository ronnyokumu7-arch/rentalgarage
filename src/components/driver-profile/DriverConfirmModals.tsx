// src/components/driver-profile/DriverConfirmModals.tsx
// Second looks for suspending and archiving a driver, and the verification link.
"use client";

import FormModal from "@/components/forms/FormModal";
import type { DriverActions } from "@/hooks/driver-profile/useDriverActions";
import Modal from "@/components/ui/Modal";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";

export default function DriverConfirmModals({ name, actions }: { name: string; actions: DriverActions }) {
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
      <Modal
        open
        onClose={close}
        title="Verification link"
        subtitle="Send it to them on WhatsApp or SMS. They add their ID, licence and a selfie."
        size="sm"
      >
        {link ? (
          <ShareLinkButtons
            url={link}
            text="Please complete your driver verification here:"
            note="Add your ID, driving licence and a selfie."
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
