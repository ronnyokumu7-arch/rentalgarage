// src/app/dashboard/partners/[id]/contract/addendum/page.tsx
// Prepare an add-on to the partner's signed contract: see exactly what they'll read, then send it.
"use client";

import { useParams } from "next/navigation";
import { FilePlus } from "@phosphor-icons/react";
import BackToPartner from "@/components/agency-partners/contract/BackToPartner";
import SendAddendumPanel from "@/components/agency-partners/contract/SendAddendumPanel";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePrepareAddendum } from "@/hooks/agency-partners/usePrepareAddendum";
import { partnerPath } from "@/lib/agency-partners/format";

export default function PrepareAddendumPage() {
  const partnerId = Number(useParams<{ id: string }>().id);
  const { detail, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const prep = usePrepareAddendum(partnerId, Boolean(detail));
  const terms = prep.preview.data?.terms;

  useSetPageHeader("Prepare add-on", detail?.partner.full_name ?? "Partner");

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (notFound) return <PartnersGate reason="not-found" />;
  if (failed) return <PartnersGate reason="failed" onRetry={() => retry()} />;
  if (!detail) return <SkeletonCard variant="card" rows={8} />;

  return (
    <div className="space-y-6 pb-10">
      <BackToPartner href={partnerPath(partnerId)} name={detail.partner.full_name} />
      {prep.preview.isError ? (
        <div className="rounded-3xl border border-surface-border bg-surface">
          <EmptyState
            icon={FilePlus}
            title="Nothing to add right now"
            description="An add-on lists new cars and new rates waiting for the partner's signature. Assign a car or change a rate first."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            {terms ? (
              <ContractDocument terms={terms} badge={<Badge variant="info" dot>Preview</Badge>} />
            ) : (
              <SkeletonCard variant="card" rows={10} />
            )}
          </div>
          <div className="min-w-0 xl:sticky xl:top-8">
            <SendAddendumPanel
              partnerName={detail.partner.full_name}
              newCars={terms?.cars.length ?? 0}
              rateChanges={terms?.rate_changes?.length ?? 0}
              error={prep.error}
              canSend={prep.canSend}
              sending={prep.sending}
              onSend={() => void prep.send()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
