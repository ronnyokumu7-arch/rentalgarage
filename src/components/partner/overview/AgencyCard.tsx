// src/components/partner/overview/AgencyCard.tsx
// Who the partner works with, how to reach them, when payday is and when the lease ends.
import { CalendarBlank, EnvelopeSimple, Handshake, Phone } from "@phosphor-icons/react";
import { formatDay, paydayText, plural, todayInNairobi } from "@/lib/partner/format";
import type { PortalAgency, PortalAgreement } from "@/lib/partner/types";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-right text-sm font-semibold text-ink-primary">{value}</dd>
    </div>
  );
}

/** Days from today to the lease's last day (0 = ends today). */
function daysLeft(lastDay: string): number {
  return Math.round((Date.parse(`${lastDay}T00:00:00Z`) - Date.parse(`${todayInNairobi()}T00:00:00Z`)) / 86_400_000);
}

function LeaseSoon({ lastDay }: { lastDay: string }) {
  const left = daysLeft(lastDay);
  if (left > 30 || left < 0) return null;
  return (
    <p className="mt-4 flex items-start gap-2 rounded-ui bg-warning-bg px-3 py-2.5 text-xs text-warning-text">
      <CalendarBlank size={14} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0" />
      {left === 0 ? "Your lease ends today." : `Your lease ends in ${plural(left, "day")}.`} To continue, your agency
      sends a renewal for you both to sign. If it isn&apos;t renewed, your cars come back to you after the end date.
    </p>
  );
}

export default function AgencyCard({ agency, agreement }: { agency: PortalAgency; agreement: PortalAgreement | null }) {
  return (
    <div className="flex min-w-0 flex-col rounded-ui border border-surface-border bg-surface p-6 shadow-card sm:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-gradient-brand text-on-brand">
          <Handshake size={20} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Your agency</p>
          <p className="truncate text-base font-bold text-ink-primary">{agency.name}</p>
        </div>
      </div>

      {agreement && (
        <dl className="mt-6 divide-y divide-surface-border border-y border-surface-border">
          <Fact
            label={agreement.status === "active" ? "Partners since" : "Partnership ended"}
            value={formatDay(agreement.ended_on ?? agreement.starts_on)}
          />
          {agreement.status === "active" && (
            <Fact label="Payday" value={paydayText(agreement.starts_on, agreement.payout_day)} />
          )}
          {agreement.status === "active" && agreement.lease_ends_on && (
            <Fact label="Lease ends" value={formatDay(agreement.lease_ends_on)} />
          )}
        </dl>
      )}
      {agreement?.status === "active" && agreement.lease_ends_on && <LeaseSoon lastDay={agreement.lease_ends_on} />}

      {(agency.phone || agency.email) && (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row xl:mt-auto xl:flex-col xl:pt-6">
          {agency.phone && (
            <a
              href={`tel:${agency.phone}`}
              className="btn-outline inline-flex flex-1 items-center justify-center gap-2 rounded-ui px-4 py-2.5 text-sm font-semibold"
            >
              <Phone size={16} weight="bold" aria-hidden="true" />
              Call {agency.phone}
            </a>
          )}
          {agency.email && (
            <a
              href={`mailto:${agency.email}`}
              className="btn-ghost inline-flex flex-1 items-center justify-center gap-2 rounded-ui px-4 py-2.5 text-sm font-semibold"
            >
              <EnvelopeSimple size={16} weight="bold" aria-hidden="true" />
              Send an email
            </a>
          )}
        </div>
      )}
    </div>
  );
}
