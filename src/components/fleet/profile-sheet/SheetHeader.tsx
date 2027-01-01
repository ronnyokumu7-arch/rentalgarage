// src/components/fleet/profile-sheet/SheetHeader.tsx
// Who the car is: logo, name and year, plate, body and seats, and its status.
"use client";

import { useTheme } from "next-themes";
import { ImageSquare, ShareNetwork } from "@phosphor-icons/react/ssr";
import { getVehicleBodyIcon, getVehicleBrandLogoUrl } from "@/components/fleet/vehicle-avatar";
import StatusBadge from "@/components/ui/StatusBadge";
import { bodyAndSeats } from "@/lib/fleet/body-types";
import { vehicleStatus } from "@/lib/status";
import type { Vehicle } from "@/lib/types";

/** `onAddPhotos`: a small link when the car has no photos yet. `onShare`: "Share" beside it. */
export default function SheetHeader({
  vehicle,
  onAddPhotos,
  onShare,
}: {
  vehicle: Vehicle;
  onAddPhotos?: () => void;
  onShare?: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark" || resolvedTheme === "premium";
  const logo = getVehicleBrandLogoUrl(vehicle);
  const BodyIcon = getVehicleBodyIcon(vehicle);
  const status = vehicleStatus(vehicle.status, vehicle.is_archived);
  const body = bodyAndSeats(vehicle.body_type, vehicle.seats);

  return (
    <div className="flex items-start gap-3 pr-8">
      <div
        className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-ui border border-surface-border ${
          isDark && logo ? "bg-white" : "bg-surface-hover"
        }`}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- small brand logo from a fixed list, same as the Fleet rows
          <img
            src={logo}
            alt={vehicle.make}
            className={`h-9 w-9 object-contain ${isDark ? "" : "mix-blend-multiply"}`}
          />
        ) : (
          <BodyIcon size={24} weight="light" aria-hidden="true" className="text-ink-muted" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="flex items-baseline gap-1.5 text-lg font-bold tracking-tight text-ink-primary">
          <span className="truncate">
            {vehicle.make} {vehicle.model}
          </span>
          <span className="shrink-0 text-xs font-semibold text-ink-subtle">{vehicle.year}</span>
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-ink-muted">
          <span className="rounded-ui border border-surface-border bg-surface-sunken px-1.5 py-0.5 font-mono font-semibold tracking-tight text-ink-secondary">
            {vehicle.plate_number.toUpperCase()}
          </span>
          <span className={body ? undefined : "text-warning-text"}>{body ?? "Body type not set"}</span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <StatusBadge {...status} size="sm" />
          {onAddPhotos && (
            <button
              type="button"
              onClick={onAddPhotos}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <ImageSquare size={14} aria-hidden="true" />
              Add photos
            </button>
          )}
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <ShareNetwork size={14} aria-hidden="true" />
              Share
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
