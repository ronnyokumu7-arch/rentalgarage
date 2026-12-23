// src/components/agency-partners/detail/ContractCard.tsx
// The partner's contract: send one, follow it to signing, countersign, or keep the paper copy on record.
// Once signed, new cars and new rates go into add-ons, prepared from here.
"use client";

import Link from "next/link";
import {
  ArrowRight,
  DownloadSimple,
  FileArrowUp,
  FilePdf,
  FilePlus,
  PaperPlaneTilt,
  Signature,
  Warning,
} from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import SectionCard from "@/components/ui/SectionCard";
import Spinner from "@/components/ui/Spinner";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { partnerPath } from "@/lib/agency-partners/format";
import {
  AGENCY_CONTRACT_STATUS,
  contractDay,
  contractMoment,
  docName,
  isOpenContract,
} from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";
import ContractHistory from "./ContractHistory";

interface Props {
  partnerId: number;
  partnerName: string;
  live: boolean;
  /** New cars plus new rates waiting for the partner's signature. */
  pendingChanges: number;
  dialogs: PartnerDialogs;
}

const primary =
  "btn-primary inline-flex items-center justify-center gap-2 rounded-ui px-4 py-2.5 text-sm font-semibold";
const outline =
  "inline-flex items-center justify-center gap-2 rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50";

function OpenContract({
  contract,
  partnerId,
  partnerName,
  dialogs,
}: { contract: PartnerContract } & Omit<Props, "live" | "pendingChanges">) {
  const view = `${partnerPath(partnerId)}/contract/${contract.id}`;
  const name = docName(contract);
  const lead =
    contract.status === "partner_signed"
      ? `${contract.partner_signer_name} signed the ${name} on ${contractMoment(contract.partner_signed_at)}. ${
          contract.kind === "addendum"
            ? "Countersign to make its changes apply."
            : "Countersign to confirm the partnership."
        }`
      : contract.status === "changes_requested"
        ? `${partnerName} asked for changes before signing.`
        : `Sent ${contractMoment(contract.sent_at)}. ${partnerName} will read and sign it in their partner account.`;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-secondary">{lead}</p>
      {contract.status === "changes_requested" && contract.partner_note && (
        <blockquote className="rounded-ui border border-warning-border bg-warning-bg px-4 py-3 text-sm text-warning-text">
          “{contract.partner_note}”
        </blockquote>
      )}
      <div className="flex flex-col gap-2">
        <Link href={view} className={primary}>
          {contract.status === "partner_signed" ? (
            <>
              <Signature size={16} weight="bold" aria-hidden="true" /> Review and countersign
            </>
          ) : contract.status === "changes_requested" ? (
            <>
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" /> Review and send again
            </>
          ) : (
            <>
              View {name} <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </>
          )}
        </Link>
        <button
          type="button"
          onClick={() => dialogs.open({ kind: "cancelContract", contract })}
          className="rounded-ui px-4 py-2 text-xs font-semibold text-ink-muted transition-colors hover:text-danger-text"
        >
          Cancel this {name}
        </button>
      </div>
    </div>
  );
}

function PendingChanges({
  count,
  partnerId,
  partnerName,
  dialogs,
}: {
  count: number;
  partnerId: number;
  partnerName: string;
  dialogs: PartnerDialogs;
}) {
  return (
    <div className="space-y-3 rounded-ui border border-warning-border bg-warning-bg p-4">
      <p className="text-sm text-warning-text">
        <span className="font-semibold">
          {count} {count === 1 ? "change waits" : "changes wait"} for {partnerName}&apos;s signature.
        </span>{" "}
        New cars and new rates apply once you both sign an add-on.
      </p>
      <div className="flex flex-col gap-2">
        <Link href={`${partnerPath(partnerId)}/contract/addendum`} className={primary}>
          <FilePlus size={16} weight="bold" aria-hidden="true" /> Prepare add-on
        </Link>
        <button
          type="button"
          onClick={() => dialogs.open({ kind: "paperAddendum" })}
          className={`${outline} bg-surface`}
        >
          <FileArrowUp size={16} aria-hidden="true" /> Upload signed paper add-on
        </button>
      </div>
    </div>
  );
}

export default function ContractCard({ partnerId, partnerName, live, pendingChanges, dialogs }: Props) {
  const data = usePartnerContracts(partnerId);
  const { current } = data;
  const history = data.contracts.filter((c) => c.kind !== "contract" && c.status === "signed");
  const status = current ? AGENCY_CONTRACT_STATUS[current.status] : null;
  const send = `${partnerPath(partnerId)}/contract/new`;

  return (
    <SectionCard
      title="Contract"
      icon={Signature}
      actions={status ? <StatusBadge label={status.label} tone={status.tone} /> : undefined}
    >
      {data.loading ? (
        <div className="flex justify-center py-6">
          <Spinner size="sm" />
        </div>
      ) : data.failed ? (
        <button type="button" onClick={data.retry} className="text-sm font-semibold text-primary">
          Couldn&apos;t load the contract. Try again
        </button>
      ) : current && isOpenContract(current) ? (
        <OpenContract contract={current} partnerId={partnerId} partnerName={partnerName} dialogs={dialogs} />
      ) : current ? (
        <div className="space-y-4">
          {live && pendingChanges > 0 && (
            <PendingChanges count={pendingChanges} partnerId={partnerId} partnerName={partnerName} dialogs={dialogs} />
          )}
          <p className="text-sm text-ink-secondary">
            {current.method === "paper"
              ? `Paper copy signed by both sides, on record since ${contractDay(current.created_at)}.`
              : `Signed by both sides on ${contractMoment(current.agency_signed_at)}.`}
          </p>
          <div className="flex flex-col gap-2">
            {current.method === "paper" ? (
              <button
                type="button"
                onClick={() => void data.openPaper(current)}
                disabled={data.isBusy("paper", current.id)}
                className={outline}
              >
                {data.isBusy("paper", current.id) ? <Spinner size="sm" /> : <FilePdf size={16} aria-hidden="true" />}
                Open signed copy
              </button>
            ) : (
              <>
                <Link href={`${partnerPath(partnerId)}/contract/${current.id}`} className={outline}>
                  View contract <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => void data.downloadPdf(current)}
                  disabled={data.isBusy("pdf", current.id)}
                  className={outline}
                >
                  {data.isBusy("pdf", current.id) ? (
                    <Spinner size="sm" />
                  ) : (
                    <DownloadSimple size={16} aria-hidden="true" />
                  )}
                  Download PDF
                </button>
              </>
            )}
          </div>
          <ContractHistory
            partnerId={partnerId}
            documents={history}
            isOpening={(c) => data.isBusy("paper", c.id)}
            onOpenPaper={(c) => void data.openPaper(c)}
          />
          {!live && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-surface-border pt-3">
              <Link href={send} className="text-xs font-semibold text-ink-muted transition-colors hover:text-primary">
                Send a new contract
              </Link>
              <button
                type="button"
                onClick={() => dialogs.open({ kind: "paperContract" })}
                className="text-xs font-semibold text-ink-muted transition-colors hover:text-primary"
              >
                Upload a new paper copy
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {live ? (
            <p className="flex items-start gap-2 rounded-ui border border-warning-border bg-warning-bg px-4 py-3 text-sm text-warning-text">
              <Warning size={16} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0" />
              This partnership has no signed contract on record yet.
            </p>
          ) : (
            <p className="text-sm text-ink-secondary">
              The partnership starts when you both sign. Send the contract to sign in the portals, or upload a paper
              copy you both signed.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Link href={send} className={primary}>
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" /> Prepare contract
            </Link>
            <button type="button" onClick={() => dialogs.open({ kind: "paperContract" })} className={outline}>
              <FileArrowUp size={16} aria-hidden="true" /> Upload signed paper copy
            </button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
