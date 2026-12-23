// src/components/agency-partners/detail/AgreementCard.tsx
// The partnership itself: waiting for a signed contract, live (with payday and lease end), or ended.
"use client";

import Link from "next/link";
import { CalendarCheck, CalendarX, Handshake } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import InfoGrid from "@/components/ui/InfoGrid";
import SectionCard from "@/components/ui/SectionCard";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { formatDay, partnerPath, paydayText, todayInNairobi } from "@/lib/agency-partners/format";
import type { PartnerAgreement } from "@/lib/agency-partners/types";

interface AgreementCardProps {
  partnerId: number;
  agreement: PartnerAgreement | null;
  dialogs: PartnerDialogs;
}

/** Days from today to the lease's last day (0 = ends today). */
const daysLeft = (lastDay: string) =>
  Math.round((Date.parse(`${lastDay}T00:00:00Z`) - Date.parse(`${todayInNairobi()}T00:00:00Z`)) / 86_400_000);

export default function AgreementCard({ partnerId, agreement, dialogs }: AgreementCardProps) {
  if (!agreement || agreement.status !== "active") {
    return (
      <SectionCard
        title="Agreement"
        icon={Handshake}
        actions={agreement ? <StatusBadge label="Ended" tone="neutral" /> : undefined}
      >
        {agreement ? (
          <InfoGrid
            columns={1}
            compact
            items={[
              { label: "Started", value: formatDay(agreement.starts_on), icon: CalendarCheck },
              { label: "Ended", value: formatDay(agreement.ended_on) },
              ...(agreement.end_reason ? [{ label: "Why it ended", value: agreement.end_reason }] : []),
            ]}
          />
        ) : (
          <EmptyState
            compact
            icon={Handshake}
            title="Not started yet"
            description="The partnership starts when the contract is signed by both sides. Its start date sets the partner's monthly payday."
          />
        )}
        {agreement && (
          <p className="mt-4 border-t border-surface-border pt-4 text-xs text-ink-muted">
            To partner again, sign a new contract. It starts a new agreement.
          </p>
        )}
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Agreement" icon={Handshake} actions={<StatusBadge label="Active" tone="success" />}>
      <div className="space-y-4">
        <InfoGrid
          columns={1}
          compact
          items={[
            { label: "Started", value: formatDay(agreement.starts_on), icon: CalendarCheck },
            { label: "Payday", value: paydayText(agreement.starts_on, agreement.payout_day) },
            {
              label: "Lease ends",
              value: agreement.lease_ends_on ? formatDay(agreement.lease_ends_on) : "No end date",
              icon: CalendarX,
            },
            ...(agreement.notes ? [{ label: "Notes", value: agreement.notes }] : []),
          ]}
        />
        {agreement.lease_ends_on && daysLeft(agreement.lease_ends_on) <= 30 && (
          <FormAlert tone="warning">
            {daysLeft(agreement.lease_ends_on) <= 0
              ? "The lease ends today."
              : `The lease ends in ${daysLeft(agreement.lease_ends_on)} ${daysLeft(agreement.lease_ends_on) === 1 ? "day" : "days"}.`}{" "}
            Send a renewal to keep the cars earning. If it isn&apos;t renewed, the partnership ends and the cars go back
            to the partner.
          </FormAlert>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-surface-border pt-4">
          {agreement.lease_ends_on && (
            <Link
              href={`${partnerPath(partnerId)}/contract/addendum`}
              className="btn-outline rounded-ui px-3 py-1.5 text-xs font-semibold"
            >
              Renew lease
            </Link>
          )}
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "end" })}
            className="btn-ghost rounded-ui px-3 py-1.5 text-xs font-semibold text-danger"
          >
            End agreement
          </button>
        </div>
      </div>
    </SectionCard>
  );
}
