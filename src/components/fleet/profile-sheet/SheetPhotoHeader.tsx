// src/components/fleet/profile-sheet/SheetPhotoHeader.tsx
// The top of a car's sheet when it has photos: the photo with the car's name,
// plate, body and status over a soft dark fade.
// Everyone gets the cover photo. With the gallery feature (a paid feature, free
// for all during the launch promotion) you can swipe through all the photos, see
// where you are (dots and "2 / 4"), and tap one to see it full screen.
"use client";

import { useRef, useState } from "react";
import SecureImage from "@/components/ui/SecureImage";
import SecureLightbox from "@/components/ui/SecureLightbox";
import StatusBadge from "@/components/ui/StatusBadge";
import type { VehiclePhoto } from "@/lib/api/vehicleProfile";
import { bodyAndSeats } from "@/lib/fleet/body-types";
import { vehicleStatus } from "@/lib/status";
import type { Vehicle } from "@/lib/types";

interface SheetPhotoHeaderProps {
  vehicle: Vehicle;
  /** The car's photos, cover first (never empty here). */
  photos: VehiclePhoto[];
  /** All photos, swiping and full screen; otherwise the cover only. */
  gallery: boolean;
}

export default function SheetPhotoHeader({ vehicle, photos, gallery }: SheetPhotoHeaderProps) {
  const shown = gallery ? photos : photos.slice(0, 1);
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState<VehiclePhoto | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const status = vehicleStatus(vehicle.status, vehicle.is_archived);
  const body = bodyAndSeats(vehicle.body_type, vehicle.seats);
  const name = `${vehicle.make} ${vehicle.model}`;

  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="relative mt-3 overflow-hidden rounded-ui border border-surface-border bg-surface-sunken">
      <div
        ref={track}
        onScroll={shown.length > 1 ? onScroll : undefined}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {shown.map((p, i) => (
          <button
            key={p.id}
            type="button"
            disabled={!gallery}
            onClick={() => setViewing(p)}
            aria-label={gallery ? `See photo ${i + 1} of ${shown.length} full screen` : undefined}
            className="relative h-52 w-full shrink-0 snap-center disabled:cursor-default"
          >
            <SecureImage
              src={p.url}
              alt={i === 0 ? name : `${name}, photo ${i + 1}`}
              className="h-full w-full object-cover"
              fallback={<span className="block h-full w-full animate-pulse bg-surface-hover" />}
            />
          </button>
        ))}
      </div>

      {/* The fade keeps white text readable on any photo, in every theme. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

      <StatusBadge
        {...status}
        size="sm"
        className="pointer-events-none absolute left-3 top-3 bg-surface/90 backdrop-blur"
      />
      {shown.length > 1 && (
        <span className="pointer-events-none absolute right-3 top-3 rounded-ui bg-black/45 px-2 py-0.5 text-2xs font-semibold tabular-nums text-white backdrop-blur">
          {index + 1} / {shown.length}
        </span>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-3.5 pb-3">
        {/* A <p>, not a heading: headings are locked to the page's text colour. */}
        <p className="flex items-baseline gap-1.5 font-display text-xl font-bold tracking-tight text-white">
          <span className="truncate">{name}</span>
          <span className="shrink-0 text-xs font-semibold text-white/70">{vehicle.year}</span>
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs font-medium text-white/85">
          <span className="rounded-ui bg-white/90 px-1.5 py-0.5 font-mono font-semibold tracking-tight text-black">
            {vehicle.plate_number.toUpperCase()}
          </span>
          {body && <span>{body}</span>}
          {shown.length > 1 && (
            <span className="ml-auto flex gap-1" aria-hidden="true">
              {shown.map((p, i) => (
                <span
                  key={p.id}
                  className={`h-1.5 rounded-full transition-all ${i === index ? "w-4 bg-white" : "w-1.5 bg-white/50"}`}
                />
              ))}
            </span>
          )}
        </div>
      </div>

      {gallery && (
        <SecureLightbox
          url={viewing?.url ?? null}
          title={viewing ? `${name}, photo ${viewing.position + 1}` : undefined}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}
