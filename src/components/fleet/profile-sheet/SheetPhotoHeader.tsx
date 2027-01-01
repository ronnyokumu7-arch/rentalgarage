// src/components/fleet/profile-sheet/SheetPhotoHeader.tsx
// The top of a car's sheet when it has photos: the photo with the car's name,
// plate, body and status over a soft dark fade.
// Everyone gets the cover photo. With the gallery feature (a paid feature, free
// for all during the launch promotion) you can swipe through all the photos, see
// where you are (dots and "2 / 4"), and tap one to open the full-screen viewer
// (black, edge to edge, swipe down to close), like a phone's own photos.
"use client";

import { useCallback, useRef, useState } from "react";
import { ShareNetwork } from "@phosphor-icons/react/ssr";
import SecureImage from "@/components/ui/SecureImage";
import PhotoViewer from "@/components/ui/photo-viewer/PhotoViewer";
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
  /** Opens "Share this car" (a paid feature); no button when not given. */
  onShare?: () => void;
}

export default function SheetPhotoHeader({ vehicle, photos, gallery, onShare }: SheetPhotoHeaderProps) {
  const shown = gallery ? photos : photos.slice(0, 1);
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const status = vehicleStatus(vehicle.status, vehicle.is_archived);
  const body = bodyAndSeats(vehicle.body_type, vehicle.seats);
  const name = `${vehicle.make} ${vehicle.model}`;

  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const openViewer = (i: number) => {
    setOrigin(frame.current?.getBoundingClientRect() ?? null);
    setViewing(i);
  };

  // Keep the strip behind the viewer on the same photo, so closing lands on it.
  const follow = useCallback((i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth });
  }, []);

  return (
    <div
      ref={frame}
      className="relative mt-3 overflow-hidden rounded-ui border border-surface-border bg-surface-sunken"
    >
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
            onClick={() => openViewer(i)}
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
      <div className="absolute right-3 top-3 flex items-center gap-2">
        {shown.length > 1 && (
          <span className="pointer-events-none rounded-ui bg-black/45 px-2 py-0.5 text-2xs font-semibold tabular-nums text-white backdrop-blur">
            {index + 1} / {shown.length}
          </span>
        )}
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            aria-label="Share this car"
            className="rounded-full bg-black/45 p-2 text-white backdrop-blur transition-colors hover:bg-black/60 active:scale-95"
          >
            <ShareNetwork size={16} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>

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
        <PhotoViewer
          photos={shown}
          startIndex={viewing}
          title={name}
          originRect={origin}
          onIndexChange={follow}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}
