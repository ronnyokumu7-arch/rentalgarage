// src/components/partner/overview/AgencyCard.tsx
// Who the partner works with, how to reach them, and when payday is.
import { EnvelopeSimple, Handshake, Phone } from "@phosphor-icons/react";
import { formatDay, paydayText } from "@/lib/partner/format";
import type { PortalAgency, PortalAgreement } from "@/lib/partner/types";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-right text-sm font-semibold text-ink-primary">{value}</dd>
    </div>
  );
}

export default function AgencyCard({ agency, agreement }: { agency: PortalAgency; agreement: PortalAgreement | null }) {
  return (
    <div className="flex min-w-0 flex-col rounded-3xl border border-surface-border bg-surface p-6 shadow-card sm:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-brand text-on-brand">
          <Handshake size={20} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Your agency</p>
          <p className="truncate text-base font-bold text-ink-primary">{agency.name}</p>
        </div>
      </div>

      {agreement && (
        <dl className="mt-6 divide-y divide-surface-border border-y border-surface-border">
          <Fact label={agreement.status === "active" ? "Partners since" : "Partnership ended"} value={formatDay(agreement.ended_on ?? agreement.starts_on)} />
          {agreement.status === "active" && <Fact label="Payday" value={paydayText(agreement.starts_on, agreement.payout_day)} />}
        </dl>
      )}

      {(agency.phone || agency.email) && (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row xl:mt-auto xl:flex-col xl:pt-6">
          {agency.phone && (
            <a href={`tel:${agency.phone}`} className="btn-outline inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
              <Phone size={16} weight="bold" aria-hidden="true" />
              Call {agency.phone}
            </a>
          )}
          {agency.email && (
            <a href={`mailto:${agency.email}`} className="btn-ghost inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
              <EnvelopeSimple size={16} weight="bold" aria-hidden="true" />
              Send an email
            </a>
          )}
        </div>
      )}
    </div>
  );
}
