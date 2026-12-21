// src/components/agency-partners/contract/ContractActionsPanel.tsx
// Beside the contract: what's happening now, and the one thing the agency can do next.
"use client";

import Link from "next/link";
import { CalendarBlank, ChatText, CheckCircle, DownloadSimple, PaperPlaneTilt, PencilSimpleLine, Signature, XCircle } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import TextField from "@/components/forms/TextField";
import ContractSignForm from "@/components/partner-contract/ContractSignForm";
import SectionCard from "@/components/ui/SectionCard";
import Spinner from "@/components/ui/Spinner";
import { addDays, todayInNairobi } from "@/lib/agency-partners/format";
import { contractMoment } from "@/lib/partner-contract/format";
import type { ContractSignInput, PartnerContract } from "@/lib/partner-contract/types";

interface Props {
  contract: PartnerContract;
  partnerName: string;
  signerName: string;
  live: boolean;
  startsOn: string;
  onStartsOn: (value: string) => void;
  submitting: boolean;
  error: string | null;
  dateError?: string;
  pdfBusy: boolean;
  onResend: () => void;
  onCountersign: (input: ContractSignInput) => Promise<unknown>;
  onDownload: () => void;
  onCancel: () => void;
}

const outline =
  "flex w-full items-center justify-center gap-2 rounded-xl border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50";

function Download({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className={outline}>
      {busy ? <Spinner size="sm" /> : <DownloadSimple size={16} aria-hidden="true" />}
      Download PDF
    </button>
  );
}

function CancelLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl py-2 text-xs font-semibold text-ink-muted transition-colors hover:text-danger-text"
    >
      Cancel this contract
    </button>
  );
}

export default function ContractActionsPanel(p: Props) {
  const { contract } = p;
  const today = todayInNairobi();

  if (contract.status === "partner_signed") {
    return (
      <SectionCard title="Countersign" icon={Signature}>
        <div className="space-y-5">
          <p className="text-sm text-ink-secondary">
            {contract.partner_signer_name} signed on {contractMoment(contract.partner_signed_at)}. Your signature confirms the
            partnership{p.live ? "" : " and starts it on the date in the contract"}.
          </p>
          {p.error && <FormAlert tone="error">{p.error}</FormAlert>}
          <ContractSignForm
            defaultName={p.signerName}
            agreeText={`I have read this contract and agree to it on behalf of the agency.`}
            submitLabel="Countersign"
            submitting={p.submitting}
            onSign={p.onCountersign}
          />
          <CancelLink onClick={p.onCancel} />
        </div>
      </SectionCard>
    );
  }

  if (contract.status === "changes_requested") {
    return (
      <SectionCard title="Changes asked for" icon={ChatText}>
        <div className="space-y-5">
          <blockquote className="rounded-xl border border-warning-border bg-warning-bg px-4 py-3 text-sm text-warning-text">
            “{contract.partner_note}”
            <span className="mt-1 block text-xs opacity-80">{contractMoment(contract.changes_requested_at)}</span>
          </blockquote>
          <p className="text-sm text-ink-secondary">
            Update the wording if needed, then send it again. {p.partnerName} will read the new version.
          </p>
          {!p.live && (
            <TextField
              label="Partnership starts on"
              type="date"
              icon={CalendarBlank}
              min={addDays(today, -365)}
              max={addDays(today, 90)}
              value={p.startsOn}
              onChange={(e) => p.onStartsOn(e.target.value)}
              error={p.dateError}
            />
          )}
          {p.error && <FormAlert tone="error">{p.error}</FormAlert>}
          <Link
            href="/dashboard/partners/contract-wording"
            className={outline}
          >
            <PencilSimpleLine size={16} aria-hidden="true" />
            Edit the wording
          </Link>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              p.onResend();
            }}
          >
            <SubmitButton loading={p.submitting} loadingLabel="Sending…">
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
              Send again
            </SubmitButton>
          </form>
          <CancelLink onClick={p.onCancel} />
        </div>
      </SectionCard>
    );
  }

  if (contract.status === "sent") {
    return (
      <SectionCard title={`Waiting for ${p.partnerName}`} icon={PaperPlaneTilt}>
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Sent {contractMoment(contract.sent_at)}. They&apos;ll read it in their partner account, then sign or ask for changes.
            You&apos;ll get a notification either way.
          </p>
          <Download busy={p.pdfBusy} onClick={p.onDownload} />
          <CancelLink onClick={p.onCancel} />
        </div>
      </SectionCard>
    );
  }

  if (contract.status === "signed") {
    return (
      <SectionCard title="Signed by both sides" icon={CheckCircle}>
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            {contract.partner_signer_name} signed on {contractMoment(contract.partner_signed_at)}, and {contract.agency_signer_name} countersigned
            on {contractMoment(contract.agency_signed_at)}. The wording can no longer change.
          </p>
          <Download busy={p.pdfBusy} onClick={p.onDownload} />
        </div>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Cancelled" icon={XCircle}>
      <p className="text-sm text-ink-secondary">
        Cancelled {contractMoment(contract.cancelled_at)}
        {contract.cancel_reason ? `: ${contract.cancel_reason}` : "."}
      </p>
    </SectionCard>
  );
}
