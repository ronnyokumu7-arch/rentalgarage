// src/app/partner/cars/page.tsx
// Every car the partner has with the agency, and what each has earned.
"use client";

import Link from "next/link";
import { CarProfile, Plus } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import CarCard from "@/components/partner/cars/CarCard";
import CarsTable from "@/components/partner/cars/CarsTable";
import CarOffersSection from "@/components/partner/offers/CarOffersSection";
import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { usePortalCars } from "@/hooks/partner/portal/usePortalCars";
import { plural } from "@/lib/partner/format";

export default function PartnerCarsPage() {
  const cars = usePortalCars();
  const onTrip = cars.data?.filter((c) => c.state === "on_trip").length ?? 0;

  return (
    <div className="space-y-6 pb-10">
      <PortalPageHeader
        title="My cars"
        description={
          cars.data && cars.data.length > 0
            ? `${plural(cars.data.length, "car")} with your agency · ${onTrip} on a trip now. Pick a car to see its details.`
            : "The cars you have with your agency."
        }
      >
        <Link
          href="/partner/cars/new"
          className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          Add a car
        </Link>
      </PortalPageHeader>

      {cars.isPending ? (
        <SkeletonCard variant="table" rows={4} />
      ) : cars.isError ? (
        <PortalRetry what="your cars" onRetry={() => void cars.refetch()} />
      ) : cars.data.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface">
          <EmptyState
            icon={CarProfile}
            title="No cars yet"
            description="Add a car and send it to your agency. Once they accept it, it shows here."
          />
        </div>
      ) : (
        <>
          <div className="hidden lg:block">
            <CarsTable cars={cars.data} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">
            {cars.data.map((car) => (
              <CarCard key={car.vehicle_id} car={car} detailed />
            ))}
          </div>
        </>
      )}

      <CarOffersSection />
    </div>
  );
}
