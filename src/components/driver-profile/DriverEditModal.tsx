// src/components/driver-profile/DriverEditModal.tsx
// One edit window per card on a driver's page: details, licence, or work & pay.
"use client";

import {
  Briefcase,
  CalendarBlank,
  Coins,
  EnvelopeSimple,
  IdentificationCard,
  Phone,
  SteeringWheel,
  User as UserIcon,
  Users,
} from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import type { DriverEdit } from "@/hooks/driver-profile/useDriverEdit";
import { EMPLOYMENT_LABEL, PAY_MODE_LABEL } from "@/lib/driver-profile/labels";

const TITLES = {
  details: { title: "Edit details", subtitle: "Their name, how to reach them, and their ID number." },
  licence: { title: "Edit licence", subtitle: "You're warned a month before it runs out." },
  work: { title: "Edit work and pay", subtitle: "How they work with you and what you pay them." },
} as const;

const EMPLOYMENT_OPTIONS = Object.entries(EMPLOYMENT_LABEL).map(([value, label]) => ({ value, label }));
const PAY_OPTIONS = Object.entries(PAY_MODE_LABEL).map(([value, label]) => ({ value, label }));

export default function DriverEditModal({ form }: { form: DriverEdit }) {
  const v = form.values;
  if (!form.section || !v) return null;
  const errors = form.fieldErrors;
  const money = (
    field: "daily_fee" | "overtime_hourly_fee" | "night_accommodation_fee" | "delivery_commission",
    label: string
  ) => (
    <TextField
      label={label}
      icon={Coins}
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      value={v[field]}
      onChange={(e) => form.set(field, e.target.value)}
      error={errors[field]}
      hint="In KES. Leave empty if it doesn't apply."
    />
  );

  return (
    <FormModal
      open
      onClose={form.close}
      title={TITLES[form.section].title}
      subtitle={TITLES[form.section].subtitle}
      submitLabel="Save changes"
      submitting={form.submitting}
      submitDisabled={!form.canSave}
      error={Object.keys(errors).length ? null : form.error}
      onSubmit={form.save}
    >
      {form.section === "details" && (
        <>
          <TextField
            label="Full name"
            icon={UserIcon}
            maxLength={150}
            required
            autoFocus
            value={v.full_name}
            onChange={(e) => form.set("full_name", e.target.value)}
            error={errors.full_name}
          />
          <TextField
            label="Phone"
            type="tel"
            icon={Phone}
            maxLength={30}
            required
            value={v.phone}
            onChange={(e) => form.set("phone", e.target.value)}
            error={errors.phone}
          />
          <TextField
            label="Email"
            type="email"
            icon={EnvelopeSimple}
            maxLength={150}
            value={v.email}
            onChange={(e) => form.set("email", e.target.value)}
            error={errors.email}
            hint="Optional."
          />
          <TextField
            label="ID number"
            icon={IdentificationCard}
            maxLength={50}
            required
            value={v.id_number}
            onChange={(e) => form.set("id_number", e.target.value)}
            error={errors.id_number}
          />
        </>
      )}

      {form.section === "licence" && (
        <>
          <TextField
            label="Licence number"
            icon={SteeringWheel}
            maxLength={50}
            required
            autoFocus
            value={v.dl_number}
            onChange={(e) => form.set("dl_number", e.target.value)}
            error={errors.dl_number}
          />
          <TextField
            label="Issued on"
            type="date"
            icon={CalendarBlank}
            value={v.dl_issued_date}
            onChange={(e) => form.set("dl_issued_date", e.target.value)}
            error={errors.dl_issued_date}
          />
          <TextField
            label="Valid until"
            type="date"
            icon={CalendarBlank}
            value={v.dl_expiry}
            onChange={(e) => form.set("dl_expiry", e.target.value)}
            error={errors.dl_expiry}
          />
        </>
      )}

      {form.section === "work" && (
        <>
          <SelectField
            label="Works as"
            icon={Briefcase}
            options={EMPLOYMENT_OPTIONS}
            value={v.employment_type}
            onChange={(e) => form.set("employment_type", e.target.value)}
            error={errors.employment_type}
          />
          {v.employment_type === "client" && (
            <SelectField
              label="Drives for"
              icon={Users}
              placeholder={form.clients ? "Choose the client" : "Loading clients…"}
              options={(form.clients ?? []).map((c) => ({ value: String(c.id), label: c.full_name }))}
              value={v.client_id}
              onChange={(e) => form.set("client_id", e.target.value)}
              error={errors.client_id}
              hint="The client whose own driver this is."
            />
          )}
          <SelectField
            label="Paid by"
            icon={Coins}
            options={PAY_OPTIONS}
            value={v.pay_mode}
            onChange={(e) => form.set("pay_mode", e.target.value)}
            error={errors.pay_mode}
          />
          {money("daily_fee", "Daily fee")}
          {money("overtime_hourly_fee", "Overtime, per hour")}
          {money("night_accommodation_fee", "Night allowance")}
          {money("delivery_commission", "Delivery commission")}
        </>
      )}
    </FormModal>
  );
}
