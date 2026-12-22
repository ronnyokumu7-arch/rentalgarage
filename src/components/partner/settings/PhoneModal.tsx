// src/components/partner/settings/PhoneModal.tsx
// Add or change the partner's own phone number.
"use client";

import { Phone } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import { usePartnerPhoneForm } from "@/hooks/partner/usePartnerPhoneForm";

export default function PhoneModal({ agencyName, onClose }: { agencyName?: string; onClose: () => void }) {
  const form = usePartnerPhoneForm(onClose);
  return (
    <FormModal
      open
      onClose={onClose}
      title="Your phone number"
      subtitle={`So ${agencyName ?? "your agency"} can reach you about your cars. We let them know when you change it.`}
      submitLabel="Save number"
      submittingLabel="Saving…"
      submitting={form.submitting}
      error={form.error}
      onSubmit={() => void form.submit()}
    >
      <TextField
        label="Phone"
        type="tel"
        icon={Phone}
        inputMode="tel"
        autoComplete="tel"
        placeholder="+254 712 345 678"
        value={form.phone}
        onChange={(e) => form.setPhone(e.target.value)}
        onBlur={form.onBlur}
        error={form.fieldError || undefined}
        hint="Leave it empty to remove your number."
        autoFocus
      />
    </FormModal>
  );
}
