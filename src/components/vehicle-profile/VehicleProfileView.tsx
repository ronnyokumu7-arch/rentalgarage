// src/components/vehicle-profile/VehicleProfileView.tsx
// A car's page in the agency dashboard.
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Car, SealCheck } from "@phosphor-icons/react";
import { NewBookingButton, useNewBookingChoices } from "@/components/bookings/NewBookingButton";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import VehicleDetailsModal from "@/components/fleet/VehicleDetailsModal";
import QuickGarageModal from "@/components/ui/QuickGarageModal";
import VehicleActionsMenu from "@/components/vehicle-profile/VehicleActionsMenu";
import VehicleAvailabilityCard from "@/components/vehicle-profile/VehicleAvailabilityCard";
import VehicleDetailsCard from "@/components/vehicle-profile/VehicleDetailsCard";
import VehicleDocumentsCard from "@/components/vehicle-profile/VehicleDocumentsCard";
import VehicleKeyNumbers from "@/components/vehicle-profile/VehicleKeyNumbers";
import VehicleOwnerCard from "@/components/vehicle-profile/VehicleOwnerCard";
import VehiclePhotosCard from "@/components/vehicle-profile/VehiclePhotosCard";
import VehicleProfileHero from "@/components/vehicle-profile/VehicleProfileHero";
import VehicleTripCard from "@/components/vehicle-profile/VehicleTripCard";
import VehicleTripsCard from "@/components/vehicle-profile/VehicleTripsCard";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";
import { useFleetList } from "@/hooks/fleet/useFleetList";
import { useVehicleActions } from "@/hooks/fleet/useVehicleActions";
import { useVehicleDetail } from "@/hooks/fleet/useVehicleDetail";
import { useVehicleOwner } from "@/hooks/vehicle-profile/useVehicleOwner";
import { useVehiclePhotos } from "@/hooks/vehicle-profile/useVehiclePhotos";
import { roadReady } from "@/lib/vehicle-profile/readiness";
import { availability, tripNumbers } from "@/lib/vehicle-profile/trips";
import type { Vehicle } from "@/lib/types";

export default function VehicleProfileView({ vehicleId }: { vehicleId: number }) {
  useSetPageHeader("Car", "Its photos, trips, documents and how road-ready it is.");
  const router = useRouter();
  const { user } = useAuth();
  const { vehicle, bookings, loading, error, refetch } = useVehicleDetail(vehicleId);
  const photos = useVehiclePhotos(vehicleId);
  const owner = useVehicleOwner(vehicleId, user?.role === "tenant_admin");
  // Only the actions: this page doesn't load the whole fleet, and after an action it re-reads this car quietly.
  const fleet = useFleetList({ load: false, onChanged: refetch });
  const [editing, setEditing] = useState<Vehicle | null>(null);
  // Phones: "New booking" lives in the ⋮ menu instead of a big button.
  const booking = useNewBookingChoices({ vehicleId });

  const actionsFor = useVehicleActions({
    setGarageVehicle: fleet.setGarageVehicle,
    setGarageModalOpen: fleet.setGarageModalOpen,
    setEditVehicle: setEditing,
    setIsEditModalOpen: () => undefined,
    handleStatusAction: fleet.handleStatusAction,
    handleArchive: async (id: number) => {
      await fleet.handleArchive(id);
      router.push("/dashboard/fleet");
    },
    handleRetire: fleet.handleRetire,
  });

  const numbers = useMemo(() => tripNumbers(bookings), [bookings]);
  const days = useMemo(() => availability(bookings), [bookings]);
  const readiness = useMemo(
    () => (vehicle ? roadReady(vehicle, photos.loading ? null : (photos.photos?.length ?? 0)) : null),
    [vehicle, photos.loading, photos.photos]
  );

  if (loading) return <p className="py-20 text-center text-sm text-ink-subtle">Loading car...</p>;

  if (error || !vehicle || !readiness) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <Car size={48} aria-hidden="true" className="mx-auto text-ink-faint" />
        <h2 className="mt-3 text-lg font-bold text-ink-primary">We couldn&apos;t find this car</h2>
        <p className="mt-1 text-sm text-ink-muted">It may have been archived, or it belongs to another agency.</p>
        <Link href="/dashboard/fleet" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          Back to Fleet
        </Link>
      </div>
    );
  }

  const name = `${vehicle.make} ${vehicle.model}`;
  const bookable = !vehicle.is_archived && vehicle.status !== "retired";
  const menu = actionsFor(vehicle).filter((a) => a.label !== "Vehicle Profile");

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/dashboard/fleet"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Fleet
      </Link>

      <VehicleProfileHero
        vehicle={vehicle}
        cover={photos.cover}
        photoCount={photos.photos?.length ?? 0}
        readiness={readiness}
        primary={bookable ? <NewBookingButton prefill={{ vehicleId: vehicle.id }} /> : null}
        menu={
          <VehicleActionsMenu
            vehicle={vehicle}
            actions={menu}
            lead={
              bookable
                ? [
                    {
                      icon: CalendarPlus,
                      label: "New booking",
                      phoneOnly: true,
                      onClick: () => undefined,
                      next: {
                        prompt: "What kind of booking?",
                        items: booking.options.map((o) => ({ icon: o.icon, label: o.label, onClick: o.onSelect })),
                      },
                    },
                  ]
                : []
            }
          />
        }
      />

      <VehicleKeyNumbers numbers={numbers} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <VehicleDetailsCard vehicle={vehicle} onEdit={bookable ? () => setEditing(vehicle) : undefined} />
          <ChecklistCard
            id="road-ready"
            icon={SealCheck}
            title="Road-ready"
            description="What this car needs before it goes out."
            items={readiness.items}
          />
          {owner && <VehicleOwnerCard owner={owner} />}
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <VehicleTripCard numbers={numbers} bookable={bookable} />
            <VehicleAvailabilityCard days={days} />
          </div>
          <VehiclePhotosCard name={name} photos={photos} />
          <VehicleDocumentsCard vehicle={vehicle} onUpdated={() => refetch()} />
          <VehicleTripsCard bookings={bookings} />
        </div>
      </div>

      <VehicleDetailsModal
        vehicle={editing}
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        onSuccess={refetch}
      />
      <QuickGarageModal
        vehicle={fleet.garageVehicle}
        open={fleet.garageModalOpen}
        onClose={() => {
          fleet.setGarageModalOpen(false);
          fleet.setGarageVehicle(null);
        }}
        onSave={fleet.handleGarageSave}
      />
      {booking.modals}
    </div>
  );
}
