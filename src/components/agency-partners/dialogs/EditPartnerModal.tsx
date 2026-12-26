// src/components/agency-partners/dialogs/EditPartnerModal.tsx
// Contact and payout details. Only changed fields are sent.
"use client";

import { useState } from "react";
import { Bank, IdentificationCard, User } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import PhoneField from "@/components/forms/PhoneField";
import TextField from "@/components/forms/TextField";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner, PartnerUpdateInput } from "@/lib/agency-partners/types";

const FIELDS = [
  "full_name",
  "phone_number",
  "id_number",
  "mpesa_phone",
  "bank_name",
  "bank_account_number",
  "bank_account_name",
] as const;
type Field = (typeof FIELDS)[number];

const fromPartner = (p: AgencyPartner) =>
  Object.fromEntries(FIELDS.map((f) => [f, p[f] ?? ""])) as Record<Field, string>;

export default function EditPartnerModal({ partner, onClose }: { partner: AgencyPartner; onClose: () => void }) {
  const [values, setValues] = useState(() => fromPartner(partner));
  const action = usePartnerAction(partner.id);

  const phoneField = (name: "phone_number" | "mpesa_phone") => ({
    value: values[name],
    onChange: (value: string) => setValues((v) => ({ ...v, [name]: value })),
    error: action.fieldErrors[name],
  });

  const field = (name: Field) => ({
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [name]: e.target.value })),
    error: action.fieldErrors[name],
    autoComplete: "off",
  });

  const changes = (): PartnerUpdateInput => {
    const original = fromPartner(partner);
    const out: Record<string, string | null> = {};
    for (const name of FIELDS) {
      const next = values[name].trim();
      if (next !== original[name].trim()) out[name] = name === "full_name" ? next : next || null;
    }
    return out as PartnerUpdateInput;
  };

  const submit = async () => {
    const data = changes();
    if (Object.keys(data).length === 0) return onClose();
    if (await action.submit(() => agencyPartnersApi.update(partner.id, data))) onClose();
  };

  return (
    <FormModal
      open
      onClose={onClose}
      title="Edit partner details"
      subtitle="To change their sign-in email, use Change email."
      submitLabel="Save changes"
      submitting={action.submitting}
      error={action.error}
      submitDisabled={!values.full_name.trim()}
      onSubmit={submit}
    >
      <TextField label="Full name" icon={User} required {...field("full_name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PhoneField label="Phone" {...phoneField("phone_number")} />
        <TextField label="ID number" icon={IdentificationCard} {...field("id_number")} />
      </div>
      <p className="pt-2 text-xs font-semibold text-ink-secondary">Where payouts go</p>
      <PhoneField label="M-Pesa number" kenyaOnly {...phoneField("mpesa_phone")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Bank" icon={Bank} {...field("bank_name")} />
        <TextField label="Account number" {...field("bank_account_number")} />
      </div>
      <TextField label="Account name" {...field("bank_account_name")} />
    </FormModal>
  );
}
