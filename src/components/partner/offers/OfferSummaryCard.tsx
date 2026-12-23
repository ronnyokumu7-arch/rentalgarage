// src/components/partner/offers/OfferSummaryCard.tsx
// The car as it was sent: read-only while the agency reviews it, and after a decision.
import { CarProfile } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import { formatDay, km } from "@/lib/partner/format";
import type { CarOffer } from "@/lib/partner/types";
import { bodyTypeLabel } from "@/lib/fleet/body-types";
import { payChoiceLabel } from "@/lib/partner/pay";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{label}</dt>
      <dd className="mt-1 truncate text-sm font-semibold text-ink-primary">{value}</dd>
    </div>
  );
}

export default function OfferSummaryCard({ offer }: { offer: CarOffer }) {
  return (
    <PortalCard
      icon={CarProfile}
      title="What you sent"
      description={offer.submitted_at ? `Sent ${formatDay(offer.submitted_at)}.` : undefined}
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
        <Fact label="Make" value={offer.make} />
        <Fact label="Model" value={offer.model} />
        <Fact label="Year" value={String(offer.year)} />
        <Fact label="Number plate" value={offer.plate_number} />
        <Fact label="Body type" value={bodyTypeLabel(offer.body_type) ?? "—"} />
        <Fact label="Seats" value={offer.seats ? String(offer.seats) : "—"} />
        <Fact label="Mileage" value={offer.current_mileage === null ? "—" : km(offer.current_mileage)} />
        <Fact label="Next service" value={offer.next_service_km === null ? "—" : km(offer.next_service_km)} />
        <Fact label="Insurance policy" value={offer.insurance_number ?? "—"} />
        <Fact label="Insurance expires" value={formatDay(offer.insurance_expiry)} />
        <Fact label="How you want to be paid" value={payChoiceLabel(offer.rate_type)} />
      </dl>
      {offer.features.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {offer.features.map((f) => (
            <li
              key={f}
              className="rounded-full border border-surface-border bg-surface-hover px-3 py-1 text-xs font-medium text-ink-secondary"
            >
              {f}
            </li>
          ))}
        </ul>
      )}
      {offer.partner_note && <p className="mt-5 text-sm text-ink-secondary">Your note: {offer.partner_note}</p>}
    </PortalCard>
  );
}
