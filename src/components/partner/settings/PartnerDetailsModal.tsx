// src/components/partner/settings/PartnerDetailsModal.tsx
// "Edit your details" for a partner: phone saved here; email has its own step;
// the name is on the contract, so only the agency changes it.
"use client";

import FormModal from "@/components/forms/FormModal";
import PhoneField from "@/components/forms/PhoneField";
import ModalEmailRow from "@/components/my-profile/ModalEmailRow";
import { usePartnerPhoneForm } from "@/hooks/partner/usePartnerPhoneForm";

interface Props {
  email: string;
  agencyName?: string;
  onClose: () => void;
  onChangeEmail: () => void;
}

export default function PartnerDetailsModal({ email, agencyName, onClose, onChangeEmail }: Props) {
  const form = usePartnerPhoneForm(onClose);
  const agency = agencyName ?? "your agency";

  return (
    <FormModal
      open
      onClose={onClose}
      title="Edit your details"
      subtitle={`So ${agency} can reach you about your cars. We let them know when your number changes.`}
      submitLabel="Save changes"
      submittingLabel="Saving…"
      submitting={form.submitting}
      error={form.error}
      onSubmit={() => void form.submit()}
    >
      <PhoneField
        label="Phone"
        value={form.phone}
        onChange={form.setPhone}
        onBlur={form.onBlur}
        error={form.fieldError || undefined}
        hint="Leave it empty to remove your number."
        autoFocus
      />
      <ModalEmailRow
        email={email}
        note="You sign in with this. Changing it needs a link sent to the new address."
        onChange={onChangeEmail}
      />
      <p className="text-xs text-ink-subtle">Your name is on your contract, so {agency} changes it for you.</p>
    </FormModal>
  );
}
