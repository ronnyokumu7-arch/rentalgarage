// src/app/partner/trips/page.tsx
// Every trip the partner's cars have made: where, when and what it earned.
"use client";

import { Suspense } from "react";
import { CarProfile, MapTrifold } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import FilterDropdown from "@/components/ui/FilterDropdown";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import SkeletonCard from "@/components/ui/SkeletonCard";
import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import TripCard from "@/components/partner/trips/TripCard";
import TripsTable from "@/components/partner/trips/TripsTable";
import { usePortalCars } from "@/hooks/partner/portal/usePortalCars";
import { usePortalTrips } from "@/hooks/partner/portal/usePortalTrips";
import { useTripFilters, type TripTab } from "@/hooks/partner/portal/useTripFilters";

const TABS: { id: TripTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Running" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

function TripsView() {
  const filters = useTripFilters();
  const cars = usePortalCars();
  const trips = usePortalTrips(filters.query);
  const carOptions = (cars.data ?? []).map((c) => ({
    value: String(c.vehicle_id),
    label: `${c.plate_number} · ${c.make} ${c.model}`,
  }));

  return (
    <div className="space-y-6 pb-10">
      <PortalPageHeader title="Trips" description="Where your cars have been and what each trip earned you." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PremiumTabSwitcher tabs={TABS} activeTab={filters.tab} onTabChange={(id) => filters.setTab(id as TripTab)} />
        {carOptions.length > 1 && (
          <FilterDropdown
            filterId="partner-trips-car"
            label="Car"
            icon={CarProfile}
            options={carOptions}
            value={filters.vehicleId ? String(filters.vehicleId) : null}
            onChange={(v) => filters.setVehicleId(v ? Number(v) : null)}
            variant="ghost"
          />
        )}
      </div>

      {trips.loading ? (
        <SkeletonCard variant="table" rows={4} />
      ) : trips.failed ? (
        <PortalRetry what="your trips" onRetry={() => void trips.retry()} />
      ) : trips.trips.length === 0 ? (
        <div className="rounded-ui border border-surface-border bg-surface">
          <EmptyState
            icon={MapTrifold}
            title={filters.narrowed ? "No trips here" : "No trips yet"}
            description={
              filters.narrowed
                ? "Nothing matches these filters. Try All, or another car."
                : "When a client takes one of your cars, the trip shows here."
            }
          />
        </div>
      ) : (
        <>
          <div className="hidden lg:block">
            <TripsTable trips={trips.trips} />
          </div>
          <ul className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:hidden">
            {trips.trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </ul>
          {trips.hasMore && (
            <button
              type="button"
              onClick={() => void trips.loadMore()}
              disabled={trips.loadingMore}
              className="btn-outline w-full rounded-ui py-3 text-sm font-semibold disabled:opacity-50"
            >
              {trips.loadingMore ? "Loading…" : "Show older trips"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function PartnerTripsPage() {
  return (
    <Suspense fallback={<SkeletonCard variant="card" rows={3} />}>
      <TripsView />
    </Suspense>
  );
}
