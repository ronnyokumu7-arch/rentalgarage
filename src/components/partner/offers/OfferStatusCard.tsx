// src/components/partner/offers/OfferStatusCard.tsx
// After sending: what happens next, and the one action that still makes sense.
"use client";

import Link from "next/link";
import { ArrowRight, Hourglass, CheckCircle, XCircle, type Icon } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { CarOffer, CarOfferStatus } from "@/lib/partner/types";

const COPY: Partial<Record<CarOfferStatus, { icon: Icon; title: string; text: string }>> = {
  submitted: {
    icon: Hourglass,
    title: "Under review",
    text: "You can't change it while your agency is looking at it. Withdraw it if something's wrong, then add it again.",
  },
  approved: {
    icon: CheckCircle,
    title: "Accepted",
    text: "It's on your cars now. Your agency gets it ready for clients; you earn from its first trip.",
  },
  declined: { icon: XCircle, title: "Not accepted", text: "Your agency's reason is shown above." },
  withdrawn: { icon: XCircle, title: "Withdrawn", text: "This car wasn't sent. Add it again any time." },
};

interface Props {
  offer: CarOffer;
  withdrawing: boolean;
  onWithdraw: () => void;
}

export default function OfferStatusCard({ offer, withdrawing, onWithdraw }: Props) {
  const copy = COPY[offer.status];
  if (!copy) return null;
  return (
    <PortalCard icon={copy.icon} title={copy.title} description={copy.text}>
      {offer.status === "approved" && offer.vehicle_id ? (
        <Link
          href={`/partner/cars/${offer.vehicle_id}`}
          className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
        >
          Go to the car
          <ArrowRight size={16} weight="bold" aria-hidden="true" />
        </Link>
      ) : offer.status === "submitted" ? (
        <button
          type="button"
          onClick={onWithdraw}
          disabled={withdrawing}
          className="w-full rounded-xl border border-surface-border py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
        >
          {withdrawing ? "Withdrawing..." : "Withdraw this car"}
        </button>
      ) : (
        <Link
          href="/partner/cars/new"
          className="flex w-full items-center justify-center rounded-xl border border-surface-border py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
        >
          Add a car
        </Link>
      )}
    </PortalCard>
  );
}
