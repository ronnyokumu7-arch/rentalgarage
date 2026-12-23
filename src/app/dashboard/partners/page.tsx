// src/app/dashboard/partners/page.tsx
// Partners list: the agency's car owners, their accounts and agreements.
"use client";

import { useState } from "react";
import Link from "next/link";
import { Handshake, Scroll } from "@phosphor-icons/react";
import PageHeader from "@/components/ui/PageHeader";
import PartnersTable from "@/components/agency-partners/list/PartnersTable";
import PartnersCards from "@/components/agency-partners/list/PartnersCards";
import InvitePartnerModal from "@/components/agency-partners/list/InvitePartnerModal";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartners } from "@/hooks/agency-partners/useAgencyPartners";
import { usePartnerListView } from "@/hooks/agency-partners/usePartnerListView";

const SUBTITLE = "Car owners whose cars you rent out: their agreements, cars and payouts.";

export default function PartnersPage() {
  const { partners, loading, failed, retry, isAdmin, ready } = useAgencyPartners();
  const view = usePartnerListView(partners);
  const [inviting, setInviting] = useState(false);

  useSetPageHeader("Partners", SUBTITLE);

  return (
    <div className="space-y-6">
      <div className="hidden sm:block">
        <PageHeader title="Partners" subtitle={SUBTITLE} icon={Handshake}>
          {isAdmin && (
            <Link
              href="/dashboard/partners/contract-wording"
              className="inline-flex items-center gap-2 rounded-ui border border-surface-border px-4 py-2 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
            >
              <Scroll size={16} aria-hidden="true" />
              Contract wording
            </Link>
          )}
        </PageHeader>
      </div>

      {ready && !isAdmin ? (
        <PartnersGate reason="not-admin" />
      ) : failed ? (
        <PartnersGate reason="failed" onRetry={() => retry()} />
      ) : (
        <>
          <PartnersTable view={view} loading={loading} onInvite={() => setInviting(true)} />
          <PartnersCards view={view} loading={loading} onInvite={() => setInviting(true)} />
        </>
      )}

      <InvitePartnerModal open={inviting} onClose={() => setInviting(false)} />
    </div>
  );
}
