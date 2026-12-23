// src/components/partner/offers/OfferHero.tsx
// The top of an offered car's page: which car, where its review stands, and the agency's note.
import { CarProfile, Quotes } from "@phosphor-icons/react";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { CAR_OFFER_STATUS } from "@/lib/partner/format";
import type { CarOffer } from "@/lib/partner/types";

export default function OfferHero({ offer }: { offer: CarOffer }) {
  const status = CAR_OFFER_STATUS[offer.status];
  return (
    <section className="relative min-w-0 overflow-hidden rounded-ui bg-gradient-brand p-6 shadow-card sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-on-brand/10 blur-3xl"
      />
      <div className="relative space-y-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-ui bg-on-brand/15 text-on-brand">
            <CarProfile size={32} weight="duotone" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-2">
            <h1 className="truncate text-2xl font-bold text-on-brand sm:text-3xl">
              {offer.make} {offer.model}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <PlateBadge plate={offer.plate_number} />
              <span className="text-sm text-on-brand/80">{offer.year}</span>
              <span className="inline-flex items-center rounded-full bg-on-brand/20 px-2.5 py-0.5 text-xs font-semibold text-on-brand">
                {status.label}
              </span>
            </div>
          </div>
        </div>
        <p className="border-t border-on-brand/15 pt-5 text-base font-semibold text-on-brand">{status.line}</p>
        {offer.agency_note && offer.status !== "draft" && (
          <blockquote className="flex gap-3 rounded-ui bg-on-brand/10 p-4 text-sm text-on-brand">
            <Quotes size={18} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-on-brand/70" />
            <span>
              <span className="block text-xs font-semibold uppercase tracking-wider text-on-brand/70">Your agency</span>
              {offer.agency_note}
            </span>
          </blockquote>
        )}
      </div>
    </section>
  );
}
