// src/app/dashboard/partners/[id]/contract/new/page.tsx
// Prepare a partner's contract: see exactly what they'll read, then send it.
"use client";

import { useParams } from "next/navigation";
import { CalendarX } from "@phosphor-icons/react";
import BackToPartner from "@/components/agency-partners/contract/BackToPartner";
import SendContractPanel from "@/components/agency-partners/contract/SendContractPanel";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePrepareContract } from "@/hooks/agency-partners/usePrepareContract";
import { partnerPath } from "@/lib/agency-partners/format";
import { shortName } from "@/lib/person-name";

export default function PrepareContractPage() {
  const partnerId = Number(useParams<{ id: string }>().id);
  const { detail, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const live = detail?.agreement?.status === "active";
  const prep = usePrepareContract(partnerId, live, Boolean(detail));

  useSetPageHeader("Prepare contract", shortName(detail?.partner.full_name) || "Partner");

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (notFound) return <PartnersGate reason="not-found" />;
  if (failed) return <PartnersGate reason="failed" onRetry={() => retry()} />;
  if (!detail) return <SkeletonCard variant="card" rows={8} />;

  return (
    <div className="space-y-6 pb-10">
      <BackToPartner href={partnerPath(partnerId)} name={detail.partner.full_name} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          {!prep.lease ? (
            <div className="rounded-ui border border-surface-border bg-surface">
              <EmptyState
                icon={CalendarX}
                title="Choose how long the lease lasts"
                description="Pick a lease period of 1 to 12 months to see the contract exactly as the partner will read it."
              />
            </div>
          ) : prep.preview.data ? (
            <ContractDocument terms={prep.preview.data.terms} badge={<StatusBadge label="Preview" tone="info" />} />
          ) : (
            <SkeletonCard variant="card" rows={10} />
          )}
        </div>
        <div className="min-w-0 xl:sticky xl:top-8">
          <SendContractPanel
            partnerName={detail.partner.full_name}
            live={live}
            startsOn={prep.startsOn}
            onStartsOn={prep.setStartsOn}
            dateError={prep.fieldErrors.starts_on}
            lease={prep.lease}
            onLease={prep.setLease}
            leaseStart={prep.leaseStart}
            leaseError={prep.fieldErrors.lease_months}
            error={prep.error}
            canSend={prep.canSend}
            sending={prep.sending}
            onSend={() => void prep.send()}
          />
        </div>
      </div>
    </div>
  );
}
