// src/lib/companies/readiness.ts
// "Ready to book": what a company needs before the agency can rent to it.
import type { Company, CompanyMissing } from "@/lib/api/companies";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { formatDay } from "@/lib/format-date";
import type { ProtectionItem } from "@/hooks/my-profile/useAccountProtection";

export function companyReadiness(c: Company): ClientReadiness {
  const needs = (section: CompanyMissing["section"]) =>
    c.missing
      .filter((m) => m.section === section)
      .map((m) => m.label)
      .join(", ");

  const part = (
    key: CompanyMissing["section"],
    done: [label: string, detail: string],
    missing: string,
    fixHref: string,
    fixLabel: string
  ): ProtectionItem => {
    const list = needs(key);
    return list
      ? { key, label: missing, detail: `Still needed: ${list}.`, done: false, fixHref, fixLabel }
      : { key, label: done[0], detail: done[1], done: true };
  };

  const documents: ProtectionItem = c.company_type
    ? part(
        "documents",
        ["Documents on file", "Everything their company type needs."],
        "Documents missing",
        "#documents",
        "Go to documents"
      )
    : {
        key: "documents",
        label: "Documents missing",
        detail: "Choose the company type first. It decides which documents are needed.",
        done: false,
        fixHref: "#details",
        fixLabel: "Go to details",
      };

  const approved = c.status === "approved";
  const items: ProtectionItem[] = [
    part(
      "details",
      ["Company details complete", "Registration, tax and contact details."],
      "Company details missing",
      "#details",
      "Go to details"
    ),
    part(
      "contacts",
      ["Company admin added", "The person who approves trips and manages the account."],
      "Company admin missing",
      "#contacts",
      "Go to contacts"
    ),
    documents,
    c.free_emails.length && !c.free_email_allowed
      ? {
          key: "email",
          label: "Free email address",
          detail: `${c.free_emails.join(", ")}. Ask for a company address, or an agency admin can allow it.`,
          done: false,
          fixHref: "#contacts",
          fixLabel: "Go to contacts",
        }
      : {
          key: "email",
          label: c.free_email_allowed ? "Free email allowed" : "Company email",
          detail: c.free_email_allowed ? `Allowed by an admin: ${c.free_email_reason}` : "No free email addresses.",
          done: true,
        },
    {
      key: "approved",
      label: approved ? "Approved by an agency admin" : "Not approved yet",
      detail: approved
        ? c.approved_at
          ? `Checked on ${formatDay(c.approved_at)}.`
          : "Checked by your team."
        : "An agency admin checks the documents and approves the company.",
      done: approved,
    },
  ];
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: true };
}
