// src/components/fleet/profile-sheet/FleetProfileSheet.tsx
// The sheet that opens when you tap a car on the phone Fleet page: a small
// profile of the car (its photos, who it is, its trip, numbers, insurance,
// documents) with the actions that fit its state. Shows the list's copy of the
// car at once, then the fresh car, its photos and trips once they load (only
// while open).
"use client";

import { useMemo, useState } from "react";
import { Warning } from "@phosphor-icons/react/ssr";
import BottomSheet from "@/components/ui/BottomSheet";
import ShareCarSheet from "@/components/fleet/share/ShareCarSheet";
import { useVehicleDetail } from "@/hooks/fleet/useVehicleDetail";
import { useVehiclePhotos } from "@/hooks/vehicle-profile/useVehiclePhotos";
import { hasFeature } from "@/lib/plans/features";
import { attentionNotes } from "@/lib/fleet/profile-sheet";
import { tripNumbers } from "@/lib/vehicle-profile/trips";
import type { Vehicle } from "@/lib/types";
import SheetActions, { type SheetActionHandlers } from "./SheetActions";
import SheetFacts from "./SheetFacts";
import SheetHeader from "./SheetHeader";
import SheetPhotoHeader from "./SheetPhotoHeader";
import SheetTripCard from "./SheetTripCard";

interface FleetProfileSheetProps {
  /** The car as the list has it; null closes the sheet. */
  vehicle: Vehicle | null;
  onClose: () => void;
  handlers: SheetActionHandlers;
}

function SheetBody({ listed, handlers }: { listed: Vehicle; handlers: SheetActionHandlers }) {
  const detail = useVehicleDetail(listed.id);
  const vehicle = detail.vehicle ?? listed;
  const currentTrip = useMemo(() => tripNumbers(detail.bookings).currentTrip, [detail.bookings]);
  const notes = attentionNotes(vehicle);
  const { photos } = useVehiclePhotos(listed.id);
  const [sharing, setSharing] = useState(false);
  // Active cars only, the same rule the server checks (insurance is checked there too).
  const shareable = !vehicle.is_archived && ["available", "rented", "maintenance"].includes(vehicle.status);
  const onShare = shareable && hasFeature("car_share_link") ? () => setSharing(true) : undefined;

  return (
    <>
      {photos && photos.length > 0 ? (
        <SheetPhotoHeader vehicle={vehicle} photos={photos} gallery={hasFeature("car_gallery")} onShare={onShare} />
      ) : (
        <SheetHeader
          vehicle={vehicle}
          onAddPhotos={photos && !vehicle.is_archived ? () => handlers.onProfile("photos") : undefined}
          onShare={onShare}
        />
      )}
      {currentTrip && <SheetTripCard booking={currentTrip} />}
      {notes.length > 0 && (
        <ul className="mt-4 space-y-1.5 rounded-ui border border-warning-border bg-warning-bg px-3.5 py-3">
          {notes.map((n) => (
            <li key={n} className="flex items-start gap-2 text-sm font-medium text-warning-text">
              <Warning size={16} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0" />
              {n}
            </li>
          ))}
        </ul>
      )}
      <SheetFacts vehicle={vehicle} />
      <SheetActions vehicle={vehicle} currentTrip={currentTrip} handlers={handlers} />
      <ShareCarSheet vehicle={sharing ? vehicle : null} coverUrl={photos?.[0]?.url} onClose={() => setSharing(false)} />
    </>
  );
}

export default function FleetProfileSheet({ vehicle, onClose, handlers }: FleetProfileSheetProps) {
  return (
    <BottomSheet open={vehicle !== null} onClose={onClose} label={vehicle ? `${vehicle.make} ${vehicle.model}` : "Car"}>
      {vehicle && <SheetBody key={vehicle.id} listed={vehicle} handlers={handlers} />}
    </BottomSheet>
  );
}
