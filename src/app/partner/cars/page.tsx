// src/app/partner/cars/page.tsx
// Every car the partner has with the agency, and what each has earned.
"use client";

import { CarProfile } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import CarCard from "@/components/partner/cars/CarCard";
import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { usePortalCars } from "@/hooks/partner/portal/usePortalCars";
import { plural } from "@/lib/partner/format";

export default function PartnerCarsPage() {
  const cars = usePortalCars();
  const onTrip = cars.data?.filter((c) => c.state === "on_trip").length ?? 0;

  return (
    <div className="space-y-8 pb-10">
      <PortalPageHeader
        title="My cars"
        description={
          cars.data && cars.data.length > 0
            ? `${plural(cars.data.length, "car")} with your agency · ${onTrip} on a trip now. Tap a car to see its trips.`
            : "The cars you have with your agency."
        }
      />

      {cars.isPending ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <SkeletonCard variant="card" rows={4} />
          <SkeletonCard variant="card" rows={4} />
          <SkeletonCard variant="card" rows={4} />
        </div>
      ) : cars.isError ? (
        <PortalRetry what="your cars" onRetry={() => void cars.refetch()} />
      ) : cars.data.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface">
          <EmptyState
            icon={CarProfile}
            title="No cars yet"
            description="Your cars will appear here once your agency links them to your account."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {cars.data.map((car) => (
            <CarCard key={car.vehicle_id} car={car} detailed />
          ))}
        </div>
      )}
    </div>
  );
}
