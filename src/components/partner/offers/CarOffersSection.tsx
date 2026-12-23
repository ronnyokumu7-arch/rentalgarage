// src/components/partner/offers/CarOffersSection.tsx
// Cars the partner has offered that aren't on their account yet (or weren't accepted).
"use client";

import Link from "next/link";
import { ArrowRight, CarProfile } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import PortalSection from "@/components/partner/shared/PortalSection";
import { useCarOffers } from "@/hooks/partner/portal/useCarOffers";
import { CAR_OFFER_STATUS, formatDay } from "@/lib/partner/format";
import type { CarOffer } from "@/lib/partner/types";

const SHOWN = new Set(["draft", "submitted", "changes_requested", "declined"]);

function OfferCard({ offer }: { offer: CarOffer }) {
  const status = CAR_OFFER_STATUS[offer.status];
  const when = offer.decided_at ?? offer.submitted_at ?? offer.created_at;
  return (
    <Link
      href={`/partner/cars/offers/${offer.id}`}
      className="group flex min-w-0 items-center gap-4 rounded-ui border border-surface-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-hover"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
        <CarProfile size={22} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate font-semibold text-ink-primary">
          {offer.make} {offer.model} <span className="font-normal text-ink-muted">{offer.year}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <PlateBadge plate={offer.plate_number} />
          <StatusBadge label={status.label} tone={status.tone} size="sm" dot={false} />
          <span className="text-xs text-ink-subtle">{formatDay(when)}</span>
        </div>
      </div>
      <ArrowRight
        size={18}
        aria-hidden="true"
        className="shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

export default function CarOffersSection() {
  const offers = useCarOffers();
  const shown = (offers.data ?? []).filter((o) => SHOWN.has(o.status));
  if (shown.length === 0) return null;
  return (
    <PortalSection title="Cars you've offered" description="Open one to finish it or see your agency's answer.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((o) => (
          <OfferCard key={o.id} offer={o} />
        ))}
      </div>
    </PortalSection>
  );
}
