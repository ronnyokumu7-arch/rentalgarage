// src/app/dashboard/partners/[id]/contract/[contractId]/page.tsx
// One partner contract: the frozen wording, and what to do next (send again, countersign, download).
"use client";

import { useParams } from "next/navigation";
import { Signature } from "@phosphor-icons/react";
import BackToPartner from "@/components/agency-partners/contract/BackToPartner";
import ContractActionsPanel from "@/components/agency-partners/contract/ContractActionsPanel";
import PartnerDialogs from "@/components/agency-partners/dialogs/PartnerDialogs";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyContract } from "@/hooks/agency-partners/useAgencyContract";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { partnerPath } from "@/lib/agency-partners/format";
import { AGENCY_CONTRACT_STATUS } from "@/lib/partner-contract/format";

export default function AgencyContractPage() {
  const params = useParams<{ id: string; contractId: string }>();
  const partnerId = Number(params.id);
  const { user } = useAuth();
  const { detail, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const view = useAgencyContract(partnerId, Number(params.contractId));
  const dialogs = usePartnerDialogs();
  const { contract } = view;

  useSetPageHeader(contract?.reference ?? "Contract", detail?.partner.full_name ?? "Partner");

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (notFound) return <PartnersGate reason="not-found" />;
  if (failed) return <PartnersGate reason="failed" onRetry={() => retry()} />;
  if (!detail || view.loading) return <SkeletonCard variant="card" rows={8} />;

  const live = detail.agreement?.status === "active";
  const status = contract ? AGENCY_CONTRACT_STATUS[contract.status] : null;

  return (
    <div className="space-y-6 pb-10">
      <BackToPartner href={partnerPath(partnerId)} name={detail.partner.full_name} />
      {!contract || !contract.terms || contract.method === "paper" ? (
        <div className="rounded-3xl border border-surface-border bg-surface">
          <EmptyState icon={Signature} title="Contract not found" description="This contract doesn't exist, or it's a paper copy. Open it from the partner's page." />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            <ContractDocument
              terms={contract.terms}
              contract={contract}
              badge={status && <Badge variant={status.variant} dot>{status.label}</Badge>}
            />
          </div>
          <div className="min-w-0 xl:sticky xl:top-8">
            <ContractActionsPanel
              contract={contract}
              partnerName={detail.partner.full_name}
              partnerHref={partnerPath(partnerId)}
              signerName={user?.full_name ?? ""}
              live={live}
              startsOn={view.startsOn}
              onStartsOn={view.setStartsOn}
              lease={view.lease}
              onLease={view.setLease}
              leaseStart={view.leaseStart(live)}
              leaseError={view.fieldErrors.lease_months}
              submitting={view.submitting}
              error={view.error}
              dateError={view.fieldErrors.starts_on}
              pdfBusy={view.isBusy("pdf", contract.id)}
              onResend={() => void view.resend(live)}
              onCountersign={view.countersign}
              onDownload={() => void view.downloadPdf(contract)}
              onCancel={() => dialogs.open({ kind: "cancelContract", contract })}
            />
          </div>
        </div>
      )}
      <PartnerDialogs detail={detail} dialogs={dialogs} />
    </div>
  );
}
