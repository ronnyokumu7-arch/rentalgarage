// src/components/vehicle-profile/VehicleProfileHero.tsx
// The top of a car's page: its cover photo, name, status at a glance and how road-ready it is.
// Same layout as a booking's top: the "⋮" sits on the title row; on phones the
// main button goes full width under the title.
"use client";

import type { ReactNode } from "react";
import { Camera, Car, CaretRight, Gauge, SealCheck, Wrench } from "@phosphor-icons/react";
import SecureImage from "@/components/ui/SecureImage";
import { formatMoney, formatPlate } from "@/lib/fleet/constants";
import { bodyAndSeats } from "@/lib/fleet/body-types";
import type { VehiclePhoto } from "@/lib/api/vehicleProfile";
import type { RoadReady } from "@/lib/vehicle-profile/readiness";
import { SERVICE_DUE_KM } from "@/lib/vehicle-profile/readiness";
import StatusBadge from "@/components/ui/StatusBadge";
import { vehicleStatus } from "@/lib/status";
import type { Vehicle } from "@/lib/types";

const LEVEL_TEXT = { strong: "Ready", good: "Almost ready", attention: "Needs attention" } as const;
const LEVEL_TONE = { strong: "text-success-text", good: "text-primary", attention: "text-warning-text" } as const;
const LEVEL_FILL = { strong: "bg-success", good: "bg-primary", attention: "bg-warning" } as const;

interface Props {
  vehicle: Vehicle;
  cover: VehiclePhoto | null;
  photoCount: number;
  readiness: RoadReady;
  /** The main button (New Booking). Beside the menu on wider screens, full width under the title on phones. */
  primary: ReactNode;
  /** The "⋮" menu: always on the title's row, at the right. */
  menu: ReactNode;
}

/** A slim "Road-ready" row: how many checks are done, as a segmented bar. Links to the checklist. */
function RoadReadyRow({ readiness }: { readiness: RoadReady }) {
  const { score, total, level, ready } = readiness;
  return (
    <a
      href="#road-ready"
      className="flex w-full items-center gap-3 rounded-ui border border-surface-border bg-surface-sunken px-3 py-2 transition-colors hover:border-surface-border-strong sm:w-72"
    >
      <SealCheck
        size={20}
        weight="fill"
        aria-hidden="true"
        className={`shrink-0 ${ready ? LEVEL_TONE[level] : "text-ink-subtle"}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">
          <span className="font-medium text-ink-muted">Road-ready · </span>
          <span className={`font-bold ${ready ? LEVEL_TONE[level] : "text-ink-subtle"}`}>
            {ready ? LEVEL_TEXT[level] : "Checking..."}
          </span>
        </span>
        <span className="mt-1.5 flex items-center gap-2">
          <span className="flex flex-1 gap-1" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${ready && i < score ? LEVEL_FILL[level] : "bg-surface-border"}`}
              />
            ))}
          </span>
          {ready && (
            <span className="shrink-0 text-xs font-semibold text-ink-muted">
              {score} of {total}
            </span>
          )}
        </span>
      </span>
      <CaretRight size={16} weight="bold" aria-hidden="true" className="shrink-0 text-ink-subtle" />
    </a>
  );
}

function BrandCover() {
  return (
    <div className="absolute inset-0 bg-gradient-brand">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-on-brand/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-on-brand/10 blur-3xl"
      />
      <Car
        aria-hidden="true"
        weight="thin"
        className="absolute bottom-0 right-6 h-40 w-40 text-on-brand/25 sm:right-16 sm:h-56 sm:w-56"
      />
    </div>
  );
}

export default function VehicleProfileHero({ vehicle, cover, photoCount, readiness, primary, menu }: Props) {
  const status = vehicleStatus(vehicle.status, vehicle.is_archived);
  const kind = bodyAndSeats(vehicle.body_type, vehicle.seats);
  const kmLeft = vehicle.next_service_km !== null ? vehicle.next_service_km - vehicle.current_mileage : null;
  const serviceChip =
    kmLeft === null
      ? null
      : kmLeft <= 0
        ? { label: "Service overdue", tone: "warning" as const }
        : kmLeft <= SERVICE_DUE_KM
          ? { label: `Service in ${kmLeft.toLocaleString()} km`, tone: "warning" as const }
          : { label: `Service in ${kmLeft.toLocaleString()} km`, tone: "neutral" as const };

  return (
    <section className="min-w-0 rounded-ui border border-surface-border bg-surface shadow-card">
      <div className="relative h-48 overflow-hidden rounded-t-ui sm:h-72">
        {cover ? (
          <SecureImage
            src={cover.url}
            alt={`${vehicle.make} ${vehicle.model}`}
            className="absolute inset-0 h-full w-full object-cover"
            fallback={<BrandCover />}
          />
        ) : (
          <BrandCover />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink-primary/50 to-transparent"
        />
        <div className="relative flex items-start justify-between gap-3 px-6 pt-5 sm:px-8 sm:pt-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-on-brand/90">
            Fleet{kind ? ` · ${kind}` : ""}
          </p>
          <a
            href="#photos"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-primary/50 px-3 py-1 text-xs font-semibold text-on-brand backdrop-blur-sm transition-colors hover:bg-ink-primary/70"
          >
            <Camera size={14} weight="bold" aria-hidden="true" />
            {photoCount ? `${photoCount} photo${photoCount === 1 ? "" : "s"}` : "Add photos"}
          </a>
        </div>
      </div>

      <div className="px-6 pb-6 pt-5 sm:px-8 sm:pb-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl"
              title={`${vehicle.make} ${vehicle.model}`}
            >
              {vehicle.make} {vehicle.model} <span className="font-semibold text-ink-subtle">{vehicle.year}</span>
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
              <span className="rounded-ui border border-surface-border bg-surface-sunken px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-ink-secondary">
                {formatPlate(vehicle.plate_number)}
              </span>
              <span className="font-semibold text-ink-primary">{formatMoney(vehicle.daily_rate)}</span>
              <span>per day</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {primary && <div className="hidden sm:block">{primary}</div>}
            {menu}
          </div>
        </div>
        {primary && <div className="mt-4 sm:hidden">{primary}</div>}

        <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex flex-wrap gap-2">
            <li>
              <StatusBadge {...status} size="md" />
            </li>
            <li>
              <StatusBadge
                tone="neutral"
                icon={Gauge}
                label={`${vehicle.current_mileage.toLocaleString()} km`}
                size="md"
              />
            </li>
            {serviceChip && (
              <li>
                <StatusBadge tone={serviceChip.tone} icon={Wrench} label={serviceChip.label} size="md" />
              </li>
            )}
          </ul>
          <RoadReadyRow readiness={readiness} />
        </div>
      </div>
    </section>
  );
}
