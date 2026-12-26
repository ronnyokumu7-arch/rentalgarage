// src/components/agency-partners/list/InvitePartnerModal.tsx
// Invite a car owner as a partner; then show the setup link that was emailed.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Envelope, User } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import Modal from "@/components/ui/Modal";
import PhoneField from "@/components/forms/PhoneField";
import TextField from "@/components/forms/TextField";
import InviteLinkPanel from "@/components/agency-partners/shared/InviteLinkPanel";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { partnerPath } from "@/lib/agency-partners/format";
import type { PartnerResult } from "@/lib/agency-partners/types";

const EMPTY = { full_name: "", email: "", phone_number: "" };

export default function InvitePartnerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [invited, setInvited] = useState<PartnerResult | null>(null);
  const action = usePartnerAction();

  const set = (field: keyof typeof EMPTY) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [field]: event.target.value }));

  const close = () => {
    setValues(EMPTY);
    setInvited(null);
    action.clearErrors();
    onClose();
  };

  const submit = async () => {
    const result = await action.submit(() =>
      agencyPartnersApi.invite({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        phone_number: values.phone_number.trim() || undefined,
      })
    );
    if (result) setInvited(result);
  };

  if (invited?.invite_link) {
    return (
      <Modal
        open={open}
        onClose={close}
        title="Invite sent"
        subtitle={invited.partner.full_name}
        footer={
          <div className="flex justify-end gap-3 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={close}
              className="rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => router.push(partnerPath(invited.partner.id))}
              className="btn-primary rounded-ui px-5 py-2.5 text-sm font-semibold"
            >
              Set up agreement
            </button>
          </div>
        }
      >
        <InviteLinkPanel name={invited.partner.full_name} email={invited.partner.email} link={invited.invite_link} />
      </Modal>
    );
  }

  return (
    <FormModal
      open={open}
      onClose={close}
      title="Invite a partner"
      subtitle="They'll get an email to set up their partner portal account."
      submitLabel="Send invite"
      submittingLabel="Sending…"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!values.full_name.trim() || !values.email.trim()}
      onSubmit={submit}
    >
      <TextField
        label="Full name"
        icon={User}
        required
        autoFocus
        autoComplete="off"
        value={values.full_name}
        onChange={set("full_name")}
        error={action.fieldErrors.full_name}
      />
      <TextField
        label="Email"
        type="email"
        icon={Envelope}
        required
        autoComplete="off"
        value={values.email}
        onChange={set("email")}
        error={action.fieldErrors.email}
        hint="They'll sign in with this email."
      />
      <PhoneField
        label="Phone"
        value={values.phone_number}
        onChange={(value) => setValues((v) => ({ ...v, phone_number: value }))}
        error={action.fieldErrors.phone_number}
      />
    </FormModal>
  );
}
