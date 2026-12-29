// src/components/client-portal/profile/OwnContactEditModal.tsx
// The client edits their addresses and emergency contact in one window.
"use client";

import { Hash, User as UserIcon } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import PhoneField from "@/components/forms/PhoneField";
import TextField from "@/components/forms/TextField";
import type { OwnContactForm } from "@/hooks/client-portal/useOwnContactForm";
import LocationField from "@/components/forms/LocationField";
import { TAX_PIN_HINT, TAX_PIN_LABEL, TAX_PIN_MAX, TAX_PIN_PLACEHOLDER, tidyTaxPin } from "@/lib/tax-pin";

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
      <LocationField
        label="Home address"
        maxLength={500}
        value={form.values.residential_address}
        onChange={(value) => form.set("residential_address", value)}
        error={errors.residential_address}
        autoFocus
      />
      <LocationField
        label="Work address"
        maxLength={500}
        value={form.values.work_address}
        onChange={(value) => form.set("work_address", value)}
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
      <PhoneField
        label="Emergency contact phone"
        value={form.values.next_of_kin_phone}
        onChange={(value) => form.set("next_of_kin_phone", value)}
        error={errors.next_of_kin_phone}
        hint="Someone we can call if something happens on a trip."
      />
      <TextField
        label={TAX_PIN_LABEL}
        icon={Hash}
        maxLength={TAX_PIN_MAX + 4}
        placeholder={TAX_PIN_PLACEHOLDER}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        className="font-mono uppercase"
        value={form.values.tax_pin}
        onChange={(e) => form.set("tax_pin", e.target.value)}
        onBlur={(e) => form.set("tax_pin", tidyTaxPin(e.target.value))}
        error={errors.tax_pin}
        hint={TAX_PIN_HINT}
      />
    </FormModal>
  );
}
