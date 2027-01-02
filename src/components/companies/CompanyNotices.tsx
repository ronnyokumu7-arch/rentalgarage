// src/components/companies/CompanyNotices.tsx
// What needs the agency's attention on this company, at the top of its page.
"use client";

import { Archive, EnvelopeSimple, Prohibit, SealCheck, WarningCircle } from "@phosphor-icons/react";
import ProfileNotices, { type ProfileNotice } from "@/components/my-profile/ProfileNotices";
import type { CompanyActions } from "@/hooks/companies/useCompanyActions";
import type { Company } from "@/lib/api/companies";

interface Props {
  company: Company;
  actions: CompanyActions;
  isAdmin: boolean;
}

export default function CompanyNotices({ company: c, actions, isAdmin }: Props) {
  const forAdmin = (list: ProfileNotice["actions"]) => (isAdmin ? list : undefined);
  const notices: ProfileNotice[] = [];

  if (c.is_archived) {
    notices.push({
      key: "archived",
      icon: Archive,
      tone: "warning",
      title: "Archived",
      text: "Restore this company to change it or book for it.",
      actions: forAdmin([{ label: "Restore", onClick: actions.restore }]),
    });
    return <ProfileNotices notices={notices} busy={actions.busy} />;
  }

  if (c.status === "suspended") {
    notices.push({
      key: "suspended",
      icon: Prohibit,
      tone: "danger",
      title: "Suspended",
      text: c.status_reason ?? "They can't be booked for until an agency admin reactivates them.",
      actions: forAdmin([{ label: "Reactivate", onClick: actions.reactivate }]),
    });
  } else if (c.status === "rejected") {
    notices.push({
      key: "rejected",
      icon: WarningCircle,
      tone: "danger",
      title: "Rejected",
      text: `${c.status_reason ?? "Something needs fixing."} Saving a change sends it back to be checked.`,
    });
  } else if (c.status === "pending" && c.status_reason) {
    notices.push({
      key: "again",
      icon: WarningCircle,
      tone: "warning",
      title: "Needs another check",
      text: c.status_reason,
    });
  }

  if (c.free_emails.length && !c.free_email_allowed) {
    const documentsIn = !!c.company_type && !c.missing.some((m) => m.section === "documents");
    notices.push({
      key: "email",
      icon: EnvelopeSimple,
      tone: "warning",
      title: "Free email address",
      text: documentsIn
        ? `${c.free_emails.join(", ")}. Ask for a company address${isAdmin ? ", or allow it if you have checked who they are." : ", or ask an agency admin to allow it."}`
        : `${c.free_emails.join(", ")}. Ask for a company address. An agency admin can allow it once the documents are in.`,
      actions: documentsIn
        ? forAdmin([{ label: "Allow it", onClick: () => actions.ask("allowFreeEmail") }])
        : undefined,
    });
  }

  if (c.status === "pending" && !c.missing.length) {
    notices.push({
      key: "ready",
      icon: SealCheck,
      tone: "info",
      title: "Ready to approve",
      text: isAdmin
        ? "Everything is in. Check the details and documents, then decide."
        : "Everything is in. An agency admin can now check and approve it.",
      actions: forAdmin([
        { label: "Approve", onClick: actions.approve },
        { label: "Reject", onClick: () => actions.ask("reject") },
      ]),
    });
  }
  return <ProfileNotices notices={notices} busy={actions.busy} />;
}
