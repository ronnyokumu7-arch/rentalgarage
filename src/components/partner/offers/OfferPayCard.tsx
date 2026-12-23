// src/components/partner/offers/OfferPayCard.tsx
// How the owner wants to be paid for this car: per trip day or a fixed monthly amount.
// Saved as soon as they choose. The agency sets the amount when it accepts the car.
"use client";

import { CalendarCheck, Car, Wallet, type Icon } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import { PAY_CHOICES } from "@/lib/partner/pay";
import type { CarOffer, CarOfferUpdate, RateType } from "@/lib/partner/types";

const ICONS: Record<RateType, Icon> = { daily: Car, monthly: CalendarCheck };

interface Props {
  offer: CarOffer;
  save: (data: CarOfferUpdate) => Promise<unknown>;
  saving: boolean;
}

export default function OfferPayCard({ offer, save, saving }: Props) {
  return (
    <PortalCard
      icon={Wallet}
      title="How you want to be paid"
      description="Your agency sets the amount when it accepts the car."
    >
      <div role="radiogroup" aria-label="How you want to be paid" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PAY_CHOICES.map(({ value, label, hint }) => {
          const selected = offer.rate_type === value;
          const OptionIcon = ICONS[value];
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={saving}
              onClick={() => {
                if (!selected) void save({ rate_type: value }).catch(() => undefined);
              }}
              className={`flex min-w-0 items-start gap-3 rounded-ui border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60 ${
                selected
                  ? "border-primary bg-primary-subtle"
                  : "border-surface-border bg-surface hover:bg-surface-hover"
              }`}
            >
              <OptionIcon
                size={20}
                weight={selected ? "fill" : "duotone"}
                aria-hidden="true"
                className={`mt-0.5 shrink-0 ${selected ? "text-primary" : "text-ink-subtle"}`}
              />
              <span className="min-w-0">
                <span className={`block text-sm font-semibold ${selected ? "text-primary" : "text-ink-primary"}`}>
                  {label}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">{hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </PortalCard>
  );
}
