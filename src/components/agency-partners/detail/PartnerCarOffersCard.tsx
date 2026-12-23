// src/components/agency-partners/detail/PartnerCarOffersCard.tsx
// Cars the partner has offered. Hidden until they send their first one.
"use client";

import { CarProfile } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import SkeletonCard from "@/components/ui/SkeletonCard";
import CarOfferRow from "@/components/agency-partners/detail/CarOfferRow";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { usePartnerCarOffers } from "@/hooks/agency-partners/usePartnerCarOffers";

interface Props {
  partnerId: number;
  /** Why cars can't be accepted right now, or null. */
  blockedReason: string | null;
  dialogs: PartnerDialogs;
}

export default function PartnerCarOffersCard({ partnerId, blockedReason, dialogs }: Props) {
  const { offers, toReview, loading, failed, retry, openDocument, isOpening } = usePartnerCarOffers(partnerId);
  if (!loading && !failed && offers.length === 0) return null;

  return (
    <SectionCard
      title="Cars offered"
      subtitle="Cars the partner wants to add. Accepting one adds it to your fleet."
      icon={CarProfile}
      actions={toReview > 0 ? <StatusBadge label={`${toReview} to review`} tone="warning" size="sm" /> : undefined}
    >
      {loading ? (
        <SkeletonCard variant="list" rows={2} />
      ) : failed ? (
        <EmptyState
          compact
          icon={CarProfile}
          title="Couldn't load offered cars"
          description="Check your connection and try again."
          action={
            <button type="button" onClick={retry} className="btn-primary rounded-ui px-3 py-1.5 text-xs font-semibold">
              Try again
            </button>
          }
        />
      ) : (
        <ul className="-my-4 divide-y divide-surface-border">
          {offers.map((o) => (
            <CarOfferRow
              key={o.id}
              offer={o}
              blockedReason={blockedReason}
              dialogs={dialogs}
              onOpenDocument={(kind) => void openDocument(o.id, kind)}
              isOpening={(kind) => isOpening(o.id, kind)}
            />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
