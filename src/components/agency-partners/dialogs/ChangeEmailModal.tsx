// src/components/agency-partners/dialogs/ChangeEmailModal.tsx
// The partner's sign-in email. Their old address is told about the change.
"use client";

import { useState } from "react";
import { Envelope } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function ChangeEmailModal({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const action = usePartnerAction(partner.id);
  const invited = partner.account_status === "invited";

  const submit = async () => {
    if (await action.submit(() => agencyPartnersApi.changeEmail(partner.id, email.trim()))) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Change sign-in email"
      subtitle={`Currently ${partner.email}`}
      submitLabel="Change email"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!email.trim()}
      onSubmit={submit}
    >
      <TextField
        label="New email"
        type="email"
        icon={Envelope}
        required
        autoFocus
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={action.fieldErrors.email}
        hint={
          invited
            ? "We'll send a fresh invite to the new address. The old invite stops working."
            : "We'll let the old address know. They'll sign in with the new email from now on."
        }
      />
    </FormModal>
  );
}
