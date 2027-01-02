// src/components/companies/AddCompanyModal.tsx
// Add Client → Corporate Client. Only the name is needed: the rest can be added later on the company's page.
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import FormModal from "@/components/forms/FormModal";
import CompanyContactsFields from "@/components/companies/CompanyContactsFields";
import CompanyDetailsFields from "@/components/companies/CompanyDetailsFields";
import CompanyDocumentPicker from "@/components/companies/CompanyDocumentPicker";
import { useCompanyOptions } from "@/hooks/companies/useCompanyOptions";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useShowFirstError } from "@/hooks/useShowFirstError";
import { companiesApi } from "@/lib/api/companies";
import { contactsOf, contactsPayload, detailsOf, detailsPayload, formProblems } from "@/lib/companies/form";
import toast from "@/lib/notifications";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-t border-surface-border pt-5">
      <h3 className="text-base font-bold text-ink-primary">{title}</h3>
      {children}
    </section>
  );
}

export default function AddCompanyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const options = useCompanyOptions(open);
  const { submitting, error, fieldErrors, run, clearErrors } = useFormSubmission();
  const [details, setDetails] = useState(() => detailsOf());
  const [contacts, setContacts] = useState(() => contactsOf());
  const [files, setFiles] = useState<Record<string, File>>({});
  const [problems, setProblems] = useState<Record<string, string>>({});
  const type = options?.types.find((t) => t.value === details.company_type);

  useEffect(() => {
    if (!open) return;
    setDetails(detailsOf());
    setContacts(contactsOf());
    setFiles({});
    setProblems({});
    clearErrors();
  }, [open, clearErrors]);

  // Each refusal makes a new fieldErrors or problems object.
  const first = useShowFirstError<HTMLDivElement>(error ? fieldErrors : Object.keys(problems).length ? problems : null);

  const submit = async () => {
    const found = formProblems(details, contacts);
    setProblems(found);
    if (Object.keys(found).length) return;
    await run(async () => {
      const company = await companiesApi.create({ ...detailsPayload(details), ...contactsPayload(contacts) });
      // The company is saved by now: a failed upload is reported, not treated as a failed save.
      const failed: string[] = [];
      for (const { kind, label } of type?.documents ?? []) {
        if (!files[kind]) continue;
        try {
          await companiesApi.uploadDocument(company.id, kind, files[kind]);
        } catch {
          failed.push(label);
        }
      }
      if (failed.length) toast.error(`${company.name} is saved, but these didn't upload: ${failed.join(", ")}.`);
      else toast.success(`${company.name} added`);
      onClose();
      router.push(`/dashboard/clients/companies/${company.id}`);
    });
  };

  const errors = { ...fieldErrors, ...problems };
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title="New company"
      subtitle="Only the name is needed now. You can add the rest later."
      submitLabel="Save company"
      submitting={submitting}
      error={error ?? (Object.keys(problems).length ? "Check the highlighted boxes." : null)}
      onSubmit={() => void submit()}
    >
      <div ref={first}>
        <CompanyDetailsFields value={details} onChange={setDetails} options={options} errors={errors} />
      </div>
      <Section title="Contacts">
        <CompanyContactsFields key={String(open)} value={contacts} onChange={setContacts} errors={errors} />
      </Section>
      <Section title="Documents">
        <CompanyDocumentPicker type={type} files={files} onChange={setFiles} />
      </Section>
    </FormModal>
  );
}
