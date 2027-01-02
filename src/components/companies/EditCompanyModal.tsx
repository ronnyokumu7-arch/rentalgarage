// src/components/companies/EditCompanyModal.tsx
// Edit one part of a company: its details or its contacts. Mounted only while open.
"use client";

import { useState } from "react";
import FormAlert from "@/components/auth/FormAlert";
import FormModal from "@/components/forms/FormModal";
import CompanyContactsFields from "@/components/companies/CompanyContactsFields";
import CompanyDetailsFields from "@/components/companies/CompanyDetailsFields";
import { useCompanyOptions } from "@/hooks/companies/useCompanyOptions";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useShowFirstError } from "@/hooks/useShowFirstError";
import { companiesApi, type Company } from "@/lib/api/companies";
import { contactsOf, contactsPayload, detailsOf, detailsPayload, formProblems } from "@/lib/companies/form";
import toast from "@/lib/notifications";

interface Props {
  company: Company;
  part: "details" | "contacts";
  onClose: () => void;
  onSaved: (company: Company) => void;
}

/** Changing one of these sends an approved company back to be checked (the server decides). */
const CHECKED = ["name", "company_type", "registration_number", "tax_id"] as const;

export default function EditCompanyModal({ company, part, onClose, onSaved }: Props) {
  const isDetails = part === "details";
  const options = useCompanyOptions();
  const { submitting, error, fieldErrors, run } = useFormSubmission();
  const [details, setDetails] = useState(() => detailsOf(company));
  const [contacts, setContacts] = useState(() => contactsOf(company));
  const [problems, setProblems] = useState<Record<string, string>>({});
  const needsRecheck =
    isDetails && company.status === "approved" && CHECKED.some((f) => details[f].trim() !== (company[f] ?? ""));

  // Each refusal makes a new fieldErrors or problems object.
  const first = useShowFirstError<HTMLDivElement>(error ? fieldErrors : Object.keys(problems).length ? problems : null);

  const submit = async () => {
    const found = formProblems(isDetails ? details : null, isDetails ? null : contacts);
    setProblems(found);
    if (Object.keys(found).length) return;
    await run(async () => {
      onSaved(await companiesApi.update(company.id, isDetails ? detailsPayload(details) : contactsPayload(contacts)));
      toast.success("Saved");
      onClose();
    });
  };

  const errors = { ...fieldErrors, ...problems };
  return (
    <FormModal
      open
      onClose={onClose}
      title={isDetails ? "Edit company details" : "Edit contacts"}
      subtitle={company.name}
      submitLabel="Save"
      submitting={submitting}
      error={error ?? (Object.keys(problems).length ? "Check the highlighted boxes." : null)}
      onSubmit={() => void submit()}
    >
      {needsRecheck && (
        <FormAlert tone="warning">Saving this sends the company back to an agency admin to approve again.</FormAlert>
      )}
      <div ref={first}>
        {isDetails ? (
          <CompanyDetailsFields value={details} onChange={setDetails} options={options} errors={errors} withExtras />
        ) : (
          <CompanyContactsFields value={contacts} onChange={setContacts} errors={errors} />
        )}
      </div>
    </FormModal>
  );
}
