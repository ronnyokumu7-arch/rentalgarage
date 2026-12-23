// src/app/partner/cars/offers/[id]/page.tsx
// A car the partner offered: finish it and send it, or follow the agency's review.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CarProfile } from "@phosphor-icons/react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import DocumentsCard from "@/components/partner/car/DocumentsCard";
import FeaturesCard from "@/components/partner/car/FeaturesCard";
import InsuranceCard from "@/components/partner/car/InsuranceCard";
import OfferDetailsCard from "@/components/partner/offers/OfferDetailsCard";
import OfferHero from "@/components/partner/offers/OfferHero";
import OfferPayCard from "@/components/partner/offers/OfferPayCard";
import OfferSendCard from "@/components/partner/offers/OfferSendCard";
import OfferStatusCard from "@/components/partner/offers/OfferStatusCard";
import OfferSummaryCard from "@/components/partner/offers/OfferSummaryCard";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { useCarOffer } from "@/hooks/partner/portal/useCarOffer";

export default function CarOfferPage() {
  const id = Number(useParams<{ id: string }>().id);
  const care = useCarOffer(id);
  const { offer } = care;
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const notFound = offer.isError && (offer.error as { response?: { status?: number } })?.response?.status === 404;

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

      {offer.isPending ? (
        <div className="space-y-6">
          <SkeletonCard variant="card" rows={3} />
          <SkeletonCard variant="card" rows={4} />
        </div>
      ) : notFound ? (
        <div className="rounded-ui border border-surface-border bg-surface">
          <EmptyState
            icon={CarProfile}
            title="Car not found"
            description="We couldn't find this car on your account."
          />
        </div>
      ) : offer.isError ? (
        <PortalRetry what="this car" onRetry={() => void offer.refetch()} />
      ) : (
        <>
          <OfferHero offer={offer.data} />
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
            <div className="min-w-0 space-y-6 xl:col-span-2">
              {care.editable ? (
                <>
                  <OfferDetailsCard offer={offer.data} save={care.save} saving={care.saving} />
                  <OfferPayCard offer={offer.data} save={care.save} saving={care.saving} />
                  <InsuranceCard
                    car={offer.data}
                    save={care.save}
                    saving={care.saving}
                    description="The car must be insured before your agency can accept it."
                    hint="Upload the certificate under Documents."
                  />
                </>
              ) : (
                <OfferSummaryCard offer={offer.data} />
              )}
              <DocumentsCard
                car={offer.data}
                readOnly={!care.editable}
                description={
                  care.editable
                    ? "PDF or a clear photo, up to 10 MB. No logbook needed."
                    : "What you sent with the car."
                }
                uploading={care.uploading}
                opening={care.opening}
                onUpload={care.uploadDocument}
                onOpen={(kind) => void care.openDocument(kind)}
              />
            </div>
            <div className="min-w-0 space-y-6 xl:sticky xl:top-8">
              {care.editable ? (
                <>
                  <OfferSendCard
                    offer={offer.data}
                    sending={care.sending}
                    withdrawing={care.withdrawing}
                    onSend={care.send}
                    onWithdraw={() => setConfirmWithdraw(true)}
                  />
                  <FeaturesCard features={offer.data.features} save={care.save} saving={care.saving} />
                </>
              ) : (
                <OfferStatusCard
                  offer={offer.data}
                  withdrawing={care.withdrawing}
                  onWithdraw={() => setConfirmWithdraw(true)}
                />
              )}
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmWithdraw}
        onClose={() => setConfirmWithdraw(false)}
        onConfirm={() => {
          setConfirmWithdraw(false);
          care.withdraw();
        }}
        loading={care.withdrawing}
        variant="danger"
        title="Withdraw this car?"
        message="Your agency won't review it. You can add it again later."
        confirmLabel="Withdraw"
      />
    </div>
  );
}
