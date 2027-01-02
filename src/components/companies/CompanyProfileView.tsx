// src/components/companies/CompanyProfileView.tsx
// A corporate client's page in the agency dashboard.
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Buildings, ClipboardText } from "@phosphor-icons/react";
import CompanyActionsBar, { CompanyMenu } from "@/components/companies/CompanyActionsBar";
import CompanyDocumentsCard from "@/components/companies/CompanyDocumentsCard";
import CompanyHero from "@/components/companies/CompanyHero";
import { CompanyContactsCard, CompanyDetailsCard } from "@/components/companies/CompanyInfoCards";
import CompanyNotices from "@/components/companies/CompanyNotices";
import CompanyReasonModal from "@/components/companies/CompanyReasonModal";
import CompanyStaffCard from "@/components/companies/CompanyStaffCard";
import EditCompanyModal from "@/components/companies/EditCompanyModal";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import EmptyState from "@/components/ui/EmptyState";
import { buttonClass } from "@/components/ui/Button";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";
import { useCompany } from "@/hooks/companies/useCompany";
import { useCompanyActions } from "@/hooks/companies/useCompanyActions";
import { companyReadiness } from "@/lib/companies/readiness";

const LIST = "/dashboard/clients?tab=corporate";

export default function CompanyProfileView({ companyId }: { companyId: number }) {
  useSetPageHeader("Company", "Their details, documents and staff drivers.");
  const { user } = useAuth();
  const isAdmin = user?.role === "tenant_admin";
  const { company, setCompany, members, loading, reload } = useCompany(companyId);
  const actions = useCompanyActions(company, setCompany);
  const [editing, setEditing] = useState<"details" | "contacts" | null>(null);

  if (loading && !company) return <p className="py-20 text-center text-sm text-ink-subtle">Loading company...</p>;
  if (!company) {
    return (
      <EmptyState
        icon={Buildings}
        title="We couldn't find this company"
        description="It may belong to another agency, or the connection dropped."
        action={
          <Link href={LIST} className={buttonClass({ variant: "secondary" })}>
            Back to Corporate
          </Link>
        }
      />
    );
  }

  const readiness = companyReadiness(company);
  const editable = !company.is_archived;
  const menu = { company, actions, isAdmin, onEdit: () => setEditing("details") };

  return (
    <div className="space-y-6 pb-10">
      <Link
        href={LIST}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Corporate clients
      </Link>

      <CompanyHero
        company={company}
        readiness={readiness}
        actions={<CompanyActionsBar {...menu} />}
        phoneMenu={<CompanyMenu {...menu} />}
      />

      <CompanyNotices company={company} actions={actions} isAdmin={isAdmin} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <CompanyDetailsCard company={company} onEdit={editable ? () => setEditing("details") : undefined} />
          <CompanyContactsCard company={company} onEdit={editable ? () => setEditing("contacts") : undefined} />
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <ChecklistCard
            id="ready"
            icon={ClipboardText}
            title="Ready to book"
            description="What you need before renting to this company."
            items={readiness.items}
          />
          <CompanyDocumentsCard company={company} editable={editable} onChanged={setCompany} />
          <CompanyStaffCard company={company} members={members} onChanged={() => void reload()} />
        </div>
      </div>

      {editing && (
        <EditCompanyModal company={company} part={editing} onClose={() => setEditing(null)} onSaved={setCompany} />
      )}
      {actions.asking && (
        <CompanyReasonModal
          company={company}
          reasonFor={actions.asking}
          onClose={actions.closeReason}
          onSaved={setCompany}
        />
      )}
    </div>
  );
}
