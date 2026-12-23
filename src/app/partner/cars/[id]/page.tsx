// src/app/partner/cars/[id]/page.tsx
// One car: health, insurance, documents, time off and what comes with it.
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CarProfile } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import CarHero from "@/components/partner/car/CarHero";
import CarHealthCard from "@/components/partner/car/CarHealthCard";
import DocumentsCard from "@/components/partner/car/DocumentsCard";
import FeaturesCard from "@/components/partner/car/FeaturesCard";
import InsuranceCard from "@/components/partner/car/InsuranceCard";
import ServiceCard from "@/components/partner/car/ServiceCard";
import TimeOffCard from "@/components/partner/car/TimeOffCard";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { useCarCare } from "@/hooks/partner/portal/useCarCare";
import { usePortalCar } from "@/hooks/partner/portal/usePortalCar";

export default function PartnerCarPage() {
  const id = Number(useParams<{ id: string }>().id);
  const car = usePortalCar(id);
  const care = useCarCare(id);
  const notFound = car.isError && (car.error as { response?: { status?: number } })?.response?.status === 404;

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

      {car.isPending ? (
        <div className="space-y-6">
          <SkeletonCard variant="card" rows={3} />
          <SkeletonCard variant="card" rows={4} />
        </div>
      ) : notFound ? (
        <div className="rounded-ui border border-surface-border bg-surface">
          <EmptyState icon={CarProfile} title="Car not found" description="This car isn't on your account any more." />
        </div>
      ) : car.isError ? (
        <PortalRetry what="this car" onRetry={() => void car.refetch()} />
      ) : (
        <>
          <CarHero car={car.data} />
          <CarHealthCard car={car.data} />
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
            <div className="min-w-0 space-y-6 xl:col-span-2">
              <InsuranceCard car={car.data} save={care.save} saving={care.saving} />
              <ServiceCard car={car.data} save={care.save} saving={care.saving} />
              <DocumentsCard
                car={car.data}
                uploading={care.uploading}
                opening={care.opening}
                onUpload={care.uploadDocument}
                onOpen={(kind) => void care.openDocument(kind)}
              />
            </div>
            <div className="min-w-0 space-y-6">
              {!car.data.waiting_for_contract && <TimeOffCard vehicleId={id} personalPrice={car.data.personal_rate} />}
              <FeaturesCard features={car.data.features} save={care.save} saving={care.saving} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
