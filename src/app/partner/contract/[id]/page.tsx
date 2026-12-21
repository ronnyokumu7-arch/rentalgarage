// src/app/partner/contract/[id]/page.tsx
// One contract: read it in full, then sign it or ask for changes.
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Signature } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import PartnerContractPanel from "@/components/partner/contract/PartnerContractPanel";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { usePortalContract } from "@/hooks/partner/portal/usePortalContract";
import { useContractFiles } from "@/hooks/partner/portal/usePortalContracts";
import { PARTNER_CONTRACT_STATUS } from "@/lib/partner-contract/format";

export default function PartnerContractPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { partner } = usePartnerAuth();
  const care = usePortalContract(id);
  const files = useContractFiles();
  const { contract } = care;
  const notFound = contract.isError && (contract.error as { response?: { status?: number } })?.response?.status === 404;
  const data = contract.data;

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/partner/contract"
        className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5" />
        Contract
      </Link>

      {contract.isPending ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <SkeletonCard variant="card" rows={8} className="xl:col-span-2" />
          <SkeletonCard variant="card" rows={4} />
        </div>
      ) : notFound || (data && !data.terms) ? (
        <div className="rounded-2xl border border-surface-border bg-surface">
          <EmptyState
            icon={Signature}
            title={notFound ? "Contract not found" : "This contract was signed on paper"}
            description={notFound ? "We couldn't find this contract on your account." : "Open the signed copy from your Contract page."}
          />
        </div>
      ) : contract.isError || !data || !data.terms ? (
        <PortalRetry what="this contract" onRetry={() => void contract.refetch()} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            <ContractDocument
              terms={data.terms}
              contract={data}
              badge={<Badge variant={PARTNER_CONTRACT_STATUS[data.status].variant}>{PARTNER_CONTRACT_STATUS[data.status].label}</Badge>}
            />
          </div>
          <div className="min-w-0 space-y-6 xl:sticky xl:top-8">
            <PartnerContractPanel
              contract={data}
              partnerName={partner?.full_name ?? ""}
              agencyName={data.terms.agency.name}
              signing={care.signing}
              asking={care.asking}
              pdfBusy={files.isBusy("pdf", data.id)}
              onSign={care.sign}
              onAsk={care.askForChanges}
              onDownload={() => void files.downloadPdf(data)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
