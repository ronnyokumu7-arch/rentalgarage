// src/components/agency-partners/contract/SendContractPanel.tsx
// Beside the preview: the lease period, the start date (new partnerships), what happens next, and Send.
"use client";

import Link from "next/link";
import { CalendarBlank, PaperPlaneTilt, PencilSimpleLine } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import TextField from "@/components/forms/TextField";
import LeaseField from "@/components/agency-partners/shared/LeaseField";
import SectionCard from "@/components/ui/SectionCard";
import { addDays, firstPayday, formatDay, paydayText, todayInNairobi } from "@/lib/agency-partners/format";

interface Props {
  partnerName: string;
  live: boolean;
  startsOn: string;
  onStartsOn: (value: string) => void;
  dateError?: string;
  lease: string;
  onLease: (value: string) => void;
  /** The lease's first day: today for a live partnership, else the start date. */
  leaseStart: string | null;
  leaseError?: string;
  error: string | null;
  canSend: boolean;
  sending: boolean;
  onSend: () => void;
}

const STEPS = [
  "They read it in their partner account and sign, or ask for changes.",
  "You countersign here.",
  "The partnership is confirmed, and both of you can download the signed PDF.",
];

export default function SendContractPanel(props: Props) {
  const today = todayInNairobi();
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(props.startsOn);
  return (
    <SectionCard title={`Send to ${props.partnerName}`} icon={PaperPlaneTilt}>
      <div className="space-y-5">
        {props.live ? (
          <p className="text-sm text-ink-secondary">
            This partnership is already running, so the contract keeps its start date and payday, and lists their cars
            at today&apos;s rates. Its lease runs from today.
          </p>
        ) : (
          <>
            <TextField
              label="Partnership starts on"
              type="date"
              icon={CalendarBlank}
              required
              min={addDays(today, -365)}
              max={addDays(today, 90)}
              value={props.startsOn}
              onChange={(e) => props.onStartsOn(e.target.value)}
              error={props.dateError}
            />
            {validDate && (
              <FormAlert tone="info">
                Payday: <span className="font-semibold">{paydayText(props.startsOn, null)}</span>, from{" "}
                {formatDay(firstPayday(props.startsOn))}.
              </FormAlert>
            )}
          </>
        )}
        <LeaseField value={props.lease} onChange={props.onLease} firstDay={props.leaseStart} error={props.leaseError} />
        <ol className="space-y-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-3 text-sm text-ink-secondary">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-xs font-bold text-primary">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        {props.error && <FormAlert tone="error">{props.error}</FormAlert>}
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              props.onSend();
            }}
          >
            <SubmitButton loading={props.sending} loadingLabel="Sending…" disabled={!props.canSend}>
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
              Send contract
            </SubmitButton>
          </form>
          <Link
            href="/dashboard/partners/contract-wording"
            className="flex items-center justify-center gap-2 rounded-ui py-2 text-xs font-semibold text-ink-muted transition-colors hover:text-primary"
          >
            <PencilSimpleLine size={14} aria-hidden="true" />
            Edit the contract wording first
          </Link>
        </div>
      </div>
    </SectionCard>
  );
}
