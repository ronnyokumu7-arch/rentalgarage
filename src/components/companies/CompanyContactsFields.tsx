// src/components/companies/CompanyContactsFields.tsx
// The people to deal with: the company admin, then finance and the signatory if they have them.
"use client";

import { useState } from "react";
import { Plus } from "@phosphor-icons/react";
import PhoneField from "@/components/forms/PhoneField";
import TextField from "@/components/forms/TextField";
import Button from "@/components/ui/Button";
import type { ContactRole } from "@/lib/api/companies";
import { CONTACT_ROLES, type ContactsValue, type ContactValue } from "@/lib/companies/form";

interface Props {
  value: ContactsValue;
  onChange: (value: ContactsValue) => void;
  errors: Record<string, string>;
}

export default function CompanyContactsFields({ value, onChange, errors }: Props) {
  // Optional contacts stay folded away until asked for.
  const [opened, setOpened] = useState<ContactRole[]>(() =>
    CONTACT_ROLES.filter(({ role }) => role === "admin" || value[role].full_name).map(({ role }) => role)
  );
  const set = (role: ContactRole, patch: Partial<ContactValue>) =>
    onChange({ ...value, [role]: { ...value[role], ...patch } });
  const folded = CONTACT_ROLES.filter(({ role }) => !opened.includes(role));

  return (
    <div className="space-y-6">
      {CONTACT_ROLES.filter(({ role }) => opened.includes(role)).map(({ role, title, about }) => (
        <fieldset key={role} className="space-y-4">
          <legend className="mb-4">
            <span className="block text-sm font-bold text-ink-primary">{title}</span>
            <span className="block text-sm text-ink-muted">{about}</span>
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="Full name"
              value={value[role].full_name}
              error={errors[`${role}.full_name`]}
              onChange={(e) => set(role, { full_name: e.target.value })}
              maxLength={255}
              autoComplete="off"
            />
            <TextField
              label="Job title"
              value={value[role].job_title}
              error={errors[`${role}.job_title`]}
              onChange={(e) => set(role, { job_title: e.target.value })}
              maxLength={120}
              autoComplete="off"
            />
            <PhoneField
              label="Phone"
              value={value[role].phone}
              error={errors[`${role}.phone`]}
              onChange={(phone) => set(role, { phone })}
            />
            <TextField
              label="Work email"
              type="email"
              value={value[role].email}
              error={errors[`${role}.email`]}
              onChange={(e) => set(role, { email: e.target.value })}
              maxLength={255}
              autoComplete="off"
            />
          </div>
        </fieldset>
      ))}
      {folded.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {folded.map(({ role, title }) => (
            <Button
              key={role}
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={() => setOpened((list) => [...list, role])}
            >
              {title}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
