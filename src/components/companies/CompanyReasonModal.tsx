// src/components/companies/CompanyReasonModal.tsx
// Rejecting, suspending, or allowing a free email: an admin writes down why. Mounted only while open.
"use client";

import { useState } from "react";
import TextAreaField from "@/components/forms/TextAreaField";
import FormModal from "@/components/forms/FormModal";
import type { ReasonFor } from "@/hooks/companies/useCompanyActions";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { companiesApi, type Company } from "@/lib/api/companies";
import toast from "@/lib/notifications";

const WORDS = {
  reject: {
    title: "Reject this company",
    subtitle: "Say what is wrong, so your team can fix it and send it back.",
    placeholder: "e.g. The CR12 is more than a year old.",
    submit: "Reject",
    done: "Company rejected",
    call: companiesApi.reject,
  },
  suspend: {
    title: "Suspend this company",
    subtitle: "They can't be booked for until you reactivate them.",
    placeholder: "e.g. Account under dispute.",
    submit: "Suspend",
    done: "Company suspended",
    call: companiesApi.suspend,
  },
  allowFreeEmail: {
    title: "Allow a free email address",
    subtitle: "Your name and reason are kept on record.",
    placeholder: "e.g. Checked their certificate and called the director.",
    submit: "Allow it",
    done: "Free email allowed",
    call: companiesApi.allowFreeEmail,
  },
} as const;

interface Props {
  company: Company;
  reasonFor: ReasonFor;
  onClose: () => void;
  onSaved: (company: Company) => void;
}

export default function CompanyReasonModal({ company, reasonFor, onClose, onSaved }: Props) {
  const words = WORDS[reasonFor];
  const [reason, setReason] = useState("");
  const { submitting, error, fieldErrors, run } = useFormSubmission();

  const submit = () =>
    void run(async () => {
      onSaved(await words.call(company.id, reason.trim()));
      toast.success(words.done);
      onClose();
    });

  return (
    <FormModal
      open
      onClose={onClose}
      title={words.title}
      subtitle={words.subtitle}
      submitLabel={words.submit}
      submitting={submitting}
      submitDisabled={reason.trim().length < 3}
      error={error}
      tone={reasonFor === "allowFreeEmail" ? "primary" : "danger"}
      onSubmit={submit}
    >
      <TextAreaField
        label="Reason"
        required
        autoFocus
        maxLength={500}
        placeholder={words.placeholder}
        value={reason}
        error={fieldErrors.reason}
        onChange={(e) => setReason(e.target.value)}
      />
    </FormModal>
  );
}
