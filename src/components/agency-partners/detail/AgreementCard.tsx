// src/components/agency-partners/detail/AgreementCard.tsx
// The partnership itself: waiting for a signed contract, live (with payday), or ended.
"use client";

import { CalendarCheck, Handshake } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import InfoGrid from "@/components/ui/InfoGrid";
import SectionCard from "@/components/ui/SectionCard";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { formatDay, paydayText } from "@/lib/agency-partners/format";
import type { PartnerAgreement } from "@/lib/agency-partners/types";

interface AgreementCardProps {
  agreement: PartnerAgreement | null;
  dialogs: PartnerDialogs;
}

export default function AgreementCard({ agreement, dialogs }: AgreementCardProps) {
  if (!agreement || agreement.status !== "active") {
    return (
      <SectionCard
        title="Agreement"
        icon={Handshake}
        actions={agreement ? <Badge variant="neutral" dot>Ended</Badge> : undefined}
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
    <SectionCard
      title="Agreement"
      icon={Handshake}
      actions={
        <Badge variant="success" dot>
          Active
        </Badge>
      }
    >
      <div className="space-y-4">
        <InfoGrid
          columns={1}
          compact
          items={[
            { label: "Started", value: formatDay(agreement.starts_on), icon: CalendarCheck },
            { label: "Payday", value: paydayText(agreement.starts_on, agreement.payout_day) },
            ...(agreement.notes ? [{ label: "Notes", value: agreement.notes }] : []),
          ]}
        />
        <div className="border-t border-surface-border pt-4">
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "end" })}
            className="btn-ghost rounded-lg px-3 py-1.5 text-xs font-semibold text-danger"
          >
            End agreement
          </button>
        </div>
      </div>
    </SectionCard>
  );
}
