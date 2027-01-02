// src/components/companies/WorkEmailModal.tsx
// A staff driver's address at the company. Their personal email and sign-in stay as they are.
"use client";

import { useState } from "react";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { companiesApi, type Company, type CompanyMember } from "@/lib/api/companies";
import toast from "@/lib/notifications";

interface Props {
  company: Company;
  member: CompanyMember;
  onClose: () => void;
  onSaved: () => void;
}

export default function WorkEmailModal({ company, member, onClose, onSaved }: Props) {
  const [email, setEmail] = useState(member.work_email ?? "");
  const { submitting, error, fieldErrors, run } = useFormSubmission();

  const submit = () =>
    void run(async () => {
      await companiesApi.setMemberEmail(company.id, member.id, email.trim() || null);
      toast.success("Work email saved");
      onSaved();
      onClose();
    });

  return (
    <FormModal
      open
      onClose={onClose}
      title="Work email"
      subtitle={`${member.full_name} at ${company.name}`}
      submitLabel="Save"
      submitting={submitting}
      error={error}
      onSubmit={submit}
    >
      <TextField
        label="Work email"
        type="email"
        autoFocus
        placeholder="name@company.co.ke"
        maxLength={255}
        autoComplete="off"
        hint="Leave it empty to remove it. Their personal email and sign-in don't change."
        value={email}
        error={fieldErrors.work_email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </FormModal>
  );
}
