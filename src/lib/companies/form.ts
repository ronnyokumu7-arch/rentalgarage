// src/lib/companies/form.ts
// The company form's values and how they are sent. Only the name is needed to save.
import { normalizePersonName } from "@/lib/client-name";
import type { Company, CompanyContact, CompanyPayload, ContactRole } from "@/lib/api/companies";

export const DETAIL_FIELDS = [
  "name",
  "trading_name",
  "company_type",
  "registration_number",
  "tax_id",
  "address",
  "phone",
  "email",
  "website",
  "notes",
] as const;

export type DetailField = (typeof DETAIL_FIELDS)[number];
export type CompanyDetails = Record<DetailField, string>;
export type ContactValue = Record<keyof CompanyContact, string>;
export type ContactsValue = Record<ContactRole, ContactValue>;

export const CONTACT_ROLES: { role: ContactRole; title: string; about: string }[] = [
  { role: "admin", title: "Company admin", about: "Approves trips and manages the account." },
  { role: "finance", title: "Finance contact", about: "Gets invoices and receipts. Optional." },
  { role: "signatory", title: "Signatory", about: "Signs the company's terms. Optional." },
];

const contactOf = (c?: CompanyContact | null): ContactValue => ({
  full_name: c?.full_name ?? "",
  job_title: c?.job_title ?? "",
  phone: c?.phone ?? "",
  email: c?.email ?? "",
});

export const detailsOf = (c?: Company | null) =>
  Object.fromEntries(DETAIL_FIELDS.map((f) => [f, c?.[f] ?? ""])) as CompanyDetails;

export const contactsOf = (c?: Company | null): ContactsValue => ({
  admin: contactOf(c?.admin),
  finance: contactOf(c?.finance),
  signatory: contactOf(c?.signatory),
});

const filled = (c: ContactValue) => Object.values(c).some((v) => v.trim());

export const detailsPayload = (v: CompanyDetails): CompanyPayload =>
  Object.fromEntries(DETAIL_FIELDS.map((f) => [f, v[f].trim() || null])) as CompanyPayload;

/** An emptied contact is sent as null, which removes it. */
export const contactsPayload = (v: ContactsValue): CompanyPayload =>
  Object.fromEntries(
    CONTACT_ROLES.map(({ role }) => {
      const c = v[role];
      if (!filled(c)) return [role, null];
      return [
        role,
        {
          full_name: normalizePersonName(c.full_name),
          job_title: c.job_title.trim() || null,
          phone: c.phone || null,
          email: c.email.trim() || null,
        },
      ];
    })
  ) as CompanyPayload;

/** What must be fixed before sending, keyed like the server's field errors. */
export function formProblems(details: CompanyDetails | null, contacts: ContactsValue | null): Record<string, string> {
  const problems: Record<string, string> = {};
  if (details && !details.name.trim()) problems.name = "Enter the company's registered name";
  if (contacts) {
    for (const { role } of CONTACT_ROLES) {
      if (filled(contacts[role]) && !contacts[role].full_name.trim())
        problems[`${role}.full_name`] = "Enter their name";
    }
  }
  return problems;
}
