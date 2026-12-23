// src/app/partner/contract/page.tsx
// The partner's contract with their agency: the one that counts now, then earlier ones.
"use client";

import Link from "next/link";
import { ArrowRight, FileText, Signature } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import ContractListItem from "@/components/partner/contract/ContractListItem";
import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import PortalSection from "@/components/partner/shared/PortalSection";
import { useContractFiles, usePortalContracts } from "@/hooks/partner/portal/usePortalContracts";
import { contractDay, contractMoment, docName, PARTNER_CONTRACT_STATUS } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

function headline(c: PartnerContract): string {
  if (c.kind === "addendum" && c.status === "sent") return "An add-on is ready for you to sign";
  switch (c.status) {
    case "sent":
      return "Ready for you to sign";
    case "changes_requested":
      return "You asked for changes";
    case "partner_signed":
      return "Waiting for your agency to countersign";
    case "signed":
      return c.method === "paper" ? "Signed on paper by both sides" : "Signed by both sides";
    default:
      return "Cancelled";
  }
}

function CurrentContract({
  contract,
  files,
}: {
  contract: PartnerContract;
  files: ReturnType<typeof useContractFiles>;
}) {
  const status = PARTNER_CONTRACT_STATUS[contract.status];
  const paper = contract.method === "paper";
  const action =
    contract.status === "sent" ? "Read and sign" : paper ? "Open signed copy" : `Read ${docName(contract)}`;
  const when = contract.agency_signed_at ?? contract.partner_signed_at ?? contract.sent_at ?? contract.created_at;
  const cta =
    "inline-flex items-center gap-2 rounded-ui bg-on-brand px-5 py-2.5 text-sm font-semibold text-primary shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-60";
  return (
    <div className="relative overflow-hidden rounded-ui bg-gradient-brand p-6 text-on-brand shadow-xl sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-on-brand/10 blur-3xl"
      />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {paper ? (
              <FileText size={30} weight="duotone" aria-hidden="true" />
            ) : (
              <Signature size={30} weight="duotone" aria-hidden="true" />
            )}
            {/* A light pill: the usual status colours don't read on the brand gradient. */}
            <span className="rounded-full bg-on-brand/15 px-3 py-1 text-xs font-bold text-on-brand ring-1 ring-on-brand/30">
              {status.label}
            </span>
          </div>
          <p className="text-2xl font-bold">{headline(contract)}</p>
          <p className="text-sm text-on-brand/80">
            {contract.kind === "addendum"
              ? `Add-on ${contract.reference} to ${contract.parent_reference ?? "your contract"}`
              : `${contract.reference} · partnership from ${contractDay(contract.starts_on)}`}{" "}
            · updated {contractMoment(when)}
          </p>
        </div>
        {paper ? (
          <button
            type="button"
            className={cta}
            disabled={!contract.has_document || files.isBusy("paper", contract.id)}
            onClick={() => void files.openPaper(contract)}
          >
            {action}
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </button>
        ) : (
          <Link href={`/partner/contract/${contract.id}`} className={cta}>
            {action}
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function PartnerContractsPage() {
  const list = usePortalContracts();
  const files = useContractFiles();

  return (
    <div className="space-y-8 pb-10">
      <PortalPageHeader title="Contract" description="The written agreement between you and your agency." />

      {list.loading ? (
        <SkeletonCard variant="card" rows={3} />
      ) : list.failed ? (
        <PortalRetry what="your contract" onRetry={list.retry} />
      ) : !list.current && list.earlier.length === 0 ? (
        <div className="rounded-ui border border-surface-border bg-surface">
          <EmptyState
            icon={Signature}
            title="No contract yet"
            description="Your agency will send your contract here. You'll get a notification and an email when it's ready to sign."
          />
        </div>
      ) : (
        <>
          {list.current && <CurrentContract contract={list.current} files={files} />}
          {list.earlier.length > 0 && (
            <PortalSection
              title="Contract history"
              description="Add-ons, notices and earlier contracts, kept here for your records."
            >
              <div className="divide-y divide-surface-border overflow-hidden rounded-ui border border-surface-border bg-surface">
                {list.earlier.map((c) => (
                  <ContractListItem
                    key={c.id}
                    contract={c}
                    opening={files.isBusy("paper", c.id)}
                    onOpenPaper={(x) => void files.openPaper(x)}
                  />
                ))}
              </div>
            </PortalSection>
          )}
        </>
      )}
    </div>
  );
}
