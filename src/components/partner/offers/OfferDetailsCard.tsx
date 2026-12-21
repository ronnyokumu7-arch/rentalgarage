// src/components/partner/offers/OfferDetailsCard.tsx
// Edit the car's basics while it's a draft or sent back for changes.
"use client";

import { CarProfile } from "@phosphor-icons/react";
import SubmitButton from "@/components/auth/SubmitButton";
import CarBasicsFields from "@/components/partner/offers/CarBasicsFields";
import PortalCard from "@/components/partner/shared/PortalCard";
import { useCarBasicsForm } from "@/hooks/partner/portal/useCarBasicsForm";
import type { CarOffer, CarOfferUpdate } from "@/lib/partner/types";

interface Props {
  offer: CarOffer;
  save: (data: CarOfferUpdate) => Promise<unknown>;
  saving: boolean;
}

export default function OfferDetailsCard({ offer, save, saving }: Props) {
  const form = useCarBasicsForm({ ...offer, note: offer.partner_note }, (values) => save(values));
  return (
    <PortalCard icon={CarProfile} title="About the car" description="Check these match the car's papers.">
      <form onSubmit={form.onSubmit} className="space-y-6">
        <CarBasicsFields form={form} showNote />
        <div className="sm:ml-auto sm:w-44">
          <SubmitButton loading={saving} loadingLabel="Saving..." disabled={!form.ready || !form.changed}>
            Save details
          </SubmitButton>
        </div>
      </form>
    </PortalCard>
  );
}
