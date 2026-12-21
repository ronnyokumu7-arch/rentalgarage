// src/app/dashboard/partners/[id]/contract/new/page.tsx
// Prepare a partner's contract: see exactly what they'll read, then send it.
"use client";

import { useParams } from "next/navigation";
import BackToPartner from "@/components/agency-partners/contract/BackToPartner";
import SendContractPanel from "@/components/agency-partners/contract/SendContractPanel";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import Badge from "@/components/ui/Badge";
import SkeletonCard from "@/components/ui/SkeletonCard";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePrepareContract } from "@/hooks/agency-partners/usePrepareContract";
import { partnerPath } from "@/lib/agency-partners/format";

export default function PrepareContractPage() {
  const partnerId = Number(useParams<{ id: string }>().id);
  const { detail, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const live = detail?.agreement?.status === "active";
  const prep = usePrepareContract(partnerId, live, Boolean(detail));

  useSetPageHeader("Prepare contract", detail?.partner.full_name ?? "Partner");

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (notFound) return <PartnersGate reason="not-found" />;
  if (failed) return <PartnersGate reason="failed" onRetry={() => retry()} />;
  if (!detail) return <SkeletonCard variant="card" rows={8} />;

  return (
    <div className="space-y-6 pb-10">
      <BackToPartner href={partnerPath(partnerId)} name={detail.partner.full_name} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          {prep.preview.data ? (
            <ContractDocument terms={prep.preview.data.terms} badge={<Badge variant="info" dot>Preview</Badge>} />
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
