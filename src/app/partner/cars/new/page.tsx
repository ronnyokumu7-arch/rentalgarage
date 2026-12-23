// src/app/partner/cars/new/page.tsx
// Offer a new car to the agency: start with the basics, then finish it on its own page.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CarProfile } from "@phosphor-icons/react";
import SubmitButton from "@/components/auth/SubmitButton";
import CarBasicsFields from "@/components/partner/offers/CarBasicsFields";
import OfferSteps from "@/components/partner/offers/OfferSteps";
import PortalCard from "@/components/partner/shared/PortalCard";
import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import { portalKeys, usePortalScope } from "@/hooks/partner/portal/portalKeys";
import { useCarBasicsForm } from "@/hooks/partner/portal/useCarBasicsForm";
import { partnerPortalApi } from "@/lib/api/partnerPortal";

export default function NewCarPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { scope } = usePortalScope();
  const start = useMutation({
    mutationFn: partnerPortalApi.startCarOffer,
    onSuccess: (offer) => {
      qc.setQueryData(portalKeys.carOffer(scope, offer.id), offer);
      void qc.invalidateQueries({ queryKey: portalKeys.carOffers(scope) });
      router.replace(`/partner/cars/offers/${offer.id}`);
    },
  });
  const form = useCarBasicsForm(
    null,
    ({ note: _note, current_mileage, next_service_km, body_type, seats, ...basics }) =>
      start.mutateAsync({
        ...basics,
        ...(body_type ? { body_type } : {}),
        ...(seats ? { seats } : {}),
        ...(current_mileage !== null && current_mileage !== undefined ? { current_mileage } : {}),
        ...(next_service_km !== null && next_service_km !== undefined ? { next_service_km } : {}),
      })
  );

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/partner/cars"
        className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft
          size={16}
          weight="bold"
          aria-hidden="true"
          className="transition-transform group-hover:-translate-x-0.5"
        />
        My cars
      </Link>
      <PortalPageHeader title="Add a car" description="Offer another car to your agency. It's saved as you go." />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <PortalCard
            icon={CarProfile}
            title="About the car"
            description="Start with the basics. You'll add insurance and documents next."
          >
            <form onSubmit={form.onSubmit} className="space-y-6">
              <CarBasicsFields form={form} autoFocus />
              <div className="sm:ml-auto sm:w-56">
                <SubmitButton loading={start.isPending} loadingLabel="Saving..." disabled={!form.ready}>
                  Continue
                </SubmitButton>
              </div>
            </form>
          </PortalCard>
        </div>
        <OfferSteps />
      </div>
    </div>
  );
}
