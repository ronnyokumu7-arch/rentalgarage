// src/components/agency-partners/contract/SendAddendumPanel.tsx
// Beside the add-on preview: an optional lease renewal, what it changes, what happens next, and Send.
"use client";

import { FilePlus, PaperPlaneTilt } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import LeaseField from "@/components/agency-partners/shared/LeaseField";
import SectionCard from "@/components/ui/SectionCard";
import { formatDay } from "@/lib/agency-partners/format";

interface Props {
  partnerName: string;
  newCars: number;
  rateChanges: number;
  /** Accepted wording changes to the signed contract. */
  wordingChanges: number;
  /** The current lease's last day. Null: open-ended. */
  leaseEndsOn: string | null;
  renew: string;
  onRenew: (value: string) => void;
  /** Where a renewal would start. */
  renewalStart: string;
  error: string | null;
  canSend: boolean;
  sending: boolean;
  onSend: () => void;
}

const STEPS = [
  "They read it in their partner account and sign, or ask for changes.",
  "You countersign here.",
  "The changes apply from then on. A renewed lease runs to its new end date.",
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function SendAddendumPanel(props: Props) {
  const parts = [
    props.newCars > 0 ? plural(props.newCars, "new car", "new cars") : null,
    props.rateChanges > 0 ? plural(props.rateChanges, "new rate", "new rates") : null,
    props.wordingChanges > 0 ? plural(props.wordingChanges, "wording change", "wording changes") : null,
    props.renew ? "a lease renewal" : null,
  ].filter(Boolean);
  return (
    <SectionCard title={`Send to ${props.partnerName}`} icon={FilePlus}>
      <div className="space-y-5">
        <p className="text-sm text-ink-secondary">
          {props.leaseEndsOn ? (
            <>
              The lease ends on <span className="font-semibold text-ink-primary">{formatDay(props.leaseEndsOn)}</span>.
            </>
          ) : (
            "This partnership has no lease end date yet. A renewal sets one."
          )}
        </p>
        <LeaseField
          label="Renew the lease"
          optional
          value={props.renew}
          onChange={props.onRenew}
          firstDay={props.renewalStart}
        />
        <p className="text-sm text-ink-secondary">
          {parts.length > 0 ? (
            <>
              This add-on lists <span className="font-semibold text-ink-primary">{parts.join(" and ")}</span>.{" "}
            </>
          ) : null}
          Everything else in the signed contract stays the same. Until it&apos;s signed, cars keep earning at their
          current rates.
        </p>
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            props.onSend();
          }}
        >
          <SubmitButton loading={props.sending} loadingLabel="Sending…" disabled={!props.canSend}>
            <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
            Send add-on
          </SubmitButton>
        </form>
      </div>
    </SectionCard>
  );
}
