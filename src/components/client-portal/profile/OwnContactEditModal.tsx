// src/components/client-portal/profile/OwnContactEditModal.tsx
// The client edits their addresses and emergency contact in one window.
"use client";

import { Phone, User as UserIcon } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import type { OwnContactForm } from "@/hooks/client-portal/useOwnContactForm";

export default function OwnContactEditModal({ form }: { form: OwnContactForm }) {
  const errors = form.fieldErrors;
  return (
    <FormModal
      open={form.open}
      onClose={form.close}
      title="Edit addresses and contact"
      subtitle="Leave a box empty to remove it."
      submitLabel="Save changes"
      submitting={form.submitting}
      submitDisabled={!form.canSave}
      error={Object.keys(errors).length ? null : form.error}
      onSubmit={form.save}
    >
      <TextAreaField
        label="Home address"
        rows={2}
        maxLength={500}
        value={form.values.residential_address}
        onChange={(e) => form.set("residential_address", e.target.value)}
        error={errors.residential_address}
        autoFocus
      />
      <TextAreaField
        label="Work address"
        rows={2}
        maxLength={500}
        value={form.values.work_address}
        onChange={(e) => form.set("work_address", e.target.value)}
        error={errors.work_address}
      />
      <TextField
        label="Emergency contact name"
        icon={UserIcon}
        maxLength={255}
        value={form.values.next_of_kin_name}
        onChange={(e) => form.set("next_of_kin_name", e.target.value)}
        error={errors.next_of_kin_name}
      />
      <TextField
        label="Emergency contact phone"
        type="tel"
        icon={Phone}
        maxLength={50}
        value={form.values.next_of_kin_phone}
        onChange={(e) => form.set("next_of_kin_phone", e.target.value)}
        error={errors.next_of_kin_phone}
        hint="Someone we can call if something happens on a trip."
      />
    </FormModal>
  );
}
