// src/components/partner/contract/PartnerContractPanel.tsx
// Beside a contract or add-on: sign it (or ask for changes), or see where it stands. Notices are for reading only.
"use client";

import { useState } from "react";
import {
  ChatText,
  CheckCircle,
  DownloadSimple,
  HourglassMedium,
  Megaphone,
  PencilSimpleLine,
  Signature,
  XCircle,
} from "@phosphor-icons/react";
import ContractSignForm from "@/components/partner-contract/ContractSignForm";
import PortalCard from "@/components/partner/shared/PortalCard";
import Spinner from "@/components/ui/Spinner";
import { contractMoment, docName } from "@/lib/partner-contract/format";
import type { ContractSignInput, PartnerContract } from "@/lib/partner-contract/types";
import AskChangesForm from "./AskChangesForm";

interface Props {
  contract: PartnerContract;
  partnerName: string;
  agencyName: string;
  signing: boolean;
  asking: boolean;
  pdfBusy: boolean;
  onSign: (input: ContractSignInput) => Promise<unknown>;
  onAsk: (note: string) => Promise<unknown>;
  /** Contracts signed in the portal: start suggesting wording changes (before or after signing). */
  onSuggest?: () => void;
  onDownload: () => void;
}

function Download({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex w-full items-center justify-center gap-2 rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
    >
      {busy ? <Spinner size="sm" /> : <DownloadSimple size={16} aria-hidden="true" />}
      Download PDF
    </button>
  );
}

export default function PartnerContractPanel(p: Props) {
  const { contract } = p;
  const [asking, setAsking] = useState(false);
  const name = docName(contract);
  const addendum = contract.kind === "addendum";

  if (contract.kind === "notice") {
    return (
      <PortalCard
        icon={Megaphone}
        title="Notice"
        description={`Recorded ${contractMoment(contract.agency_signed_at)}.`}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            {p.agencyName} took back a car under your contract. There&apos;s nothing to sign. Money it earned before
            this stays yours.
          </p>
          <Download busy={p.pdfBusy} onClick={p.onDownload} />
        </div>
      </PortalCard>
    );
  }

  if (contract.status === "sent") {
    return (
      <PortalCard
        icon={asking ? ChatText : Signature}
        title={asking ? "Ask for changes" : `Sign your ${name}`}
        description={asking ? undefined : "Read it all first. If something isn't right, ask for changes instead."}
      >
        {asking ? (
          <AskChangesForm
            agencyName={p.agencyName}
            sending={p.asking}
            onSend={p.onAsk}
            onBack={() => setAsking(false)}
          />
        ) : (
          <div className="space-y-4">
            <ContractSignForm
              signerName={p.partnerName}
              agreeText={`I have read this ${name}, I understand it, and I agree to it.`}
              submitLabel={addendum ? "Sign add-on" : "Sign contract"}
              submitting={p.signing}
              onSign={p.onSign}
            />
            <button
              type="button"
              onClick={() => (p.onSuggest ? p.onSuggest() : setAsking(true))}
              className="w-full rounded-ui py-2 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
            >
              {p.onSuggest ? "Something needs changing? Suggest changes" : "Something needs changing? Ask for changes"}
            </button>
          </div>
        )}
      </PortalCard>
    );
  }

  if (contract.status === "changes_requested") {
    return (
      <PortalCard
        icon={ChatText}
        title="Changes asked for"
        description={`${p.agencyName} will answer and send you an updated ${name}.`}
      >
        <blockquote className="rounded-ui border border-surface-border bg-surface-hover px-4 py-3 text-sm text-ink-secondary">
          “{contract.partner_note}”
          <span className="mt-1 block text-xs text-ink-subtle">
            You wrote this {contractMoment(contract.changes_requested_at)}
          </span>
        </blockquote>
      </PortalCard>
    );
  }

  if (contract.status === "partner_signed") {
    return (
      <PortalCard
        icon={HourglassMedium}
        title="Waiting for your agency"
        description={`You signed on ${contractMoment(contract.partner_signed_at)}.`}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            {p.agencyName} will countersign next. You&apos;ll get a notification and an email when it&apos;s done.
          </p>
          <Download busy={p.pdfBusy} onClick={p.onDownload} />
        </div>
      </PortalCard>
    );
  }

  if (contract.status === "signed") {
    return (
      <PortalCard
        icon={CheckCircle}
        title="Signed by both sides"
        description={`Countersigned ${contractMoment(contract.agency_signed_at)}.`}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            {addendum
              ? "Its new cars and rates now apply. Its wording can no longer change."
              : p.onSuggest
                ? "This is your partnership contract. To change its wording, suggest a change: it only applies once you both sign an add-on."
                : "This is your partnership contract. Its wording can no longer change."}
          </p>
          {p.onSuggest && (
            <button
              type="button"
              onClick={p.onSuggest}
              className="flex w-full items-center justify-center gap-2 rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
            >
              <PencilSimpleLine size={16} aria-hidden="true" />
              Suggest a change
            </button>
          )}
          <Download busy={p.pdfBusy} onClick={p.onDownload} />
        </div>
      </PortalCard>
    );
  }

  return (
    <PortalCard icon={XCircle} title="Cancelled" description={`Cancelled ${contractMoment(contract.cancelled_at)}.`}>
      <p className="text-sm text-ink-secondary">
        {contract.cancel_reason ?? `${p.agencyName} cancelled this ${name}.`}
      </p>
    </PortalCard>
  );
}
