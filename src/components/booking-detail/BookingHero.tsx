// src/components/booking-detail/BookingHero.tsx
// The top of a booking: the car's photo, who is renting it, when, and the next step.
"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Archive, CalendarCheck, CalendarX, Car, Clock, SteeringWheel } from "@phosphor-icons/react";
import SecureImage from "@/components/ui/SecureImage";
import StatusBadge from "@/components/ui/StatusBadge";
import type { VehiclePhoto } from "@/lib/api/vehicleProfile";
import {
  carName,
  clientName,
  dateTime,
  dayCount,
  pickupAt,
  returnAt,
  serviceLabel,
  tripDays,
} from "@/lib/booking-detail/format";
import { formatPlate } from "@/lib/fleet/constants";
import { BOOKING_STATUS, statusOf } from "@/lib/status";
import type { Booking } from "@/lib/types";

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
        className="absolute bottom-0 right-6 h-32 w-32 text-on-brand/25 sm:right-16 sm:h-44 sm:w-44"
      />
    </div>
  );
}

interface Props {
  booking: Booking;
  cover: VehiclePhoto | null;
  /** The next-step button: beside the title on wider screens, full width under it on a phone. */
  stepButton: ReactNode;
  /** The "⋮" menu: always on the title's row, at the right. */
  menu: ReactNode;
}

export default function BookingHero({ booking, cover, stepButton, menu }: Props) {
  const driver = booking.driver?.full_name;
  const plate = booking.vehicle?.plate_number ?? booking.vehicle_plate;

  return (
    <section className="min-w-0 rounded-ui border border-surface-border bg-surface shadow-card">
      <div className="relative h-36 overflow-hidden rounded-t-ui sm:h-52">
        {cover ? (
          <SecureImage
            src={cover.url}
            alt={carName(booking)}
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
            Booking · {booking.booking_number || `#${booking.id}`}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <span className="rounded-full bg-surface p-0.5 shadow-card">
              <StatusBadge {...statusOf(BOOKING_STATUS, booking.status)} size="md" />
            </span>
            {booking.is_archived && (
              <span className="rounded-full bg-surface p-0.5 shadow-card">
                <StatusBadge label="Archived" tone="neutral" icon={Archive} size="md" />
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-6 pb-6 pt-5 sm:px-8 sm:pb-8">
        <div id="booking-actions" className="scroll-mt-24">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1
                className="truncate text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl"
                title={carName(booking)}
              >
                {carName(booking)}
                {plate && (
                  <span className="ml-3 rounded-ui border border-surface-border bg-surface-sunken px-2 py-0.5 align-middle font-mono text-xs font-semibold tracking-wider text-ink-secondary">
                    {formatPlate(plate)}
                  </span>
                )}
              </h1>
              <p className="mt-1 truncate text-sm text-ink-muted">
                For{" "}
                <Link
                  href={`/dashboard/clients/${booking.client_id}`}
                  className="font-semibold text-ink-primary underline-offset-2 hover:text-primary hover:underline"
                >
                  {clientName(booking)}
                </Link>{" "}
                · {serviceLabel(booking.service_type)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {stepButton && <div className="hidden sm:block">{stepButton}</div>}
              {menu}
            </div>
          </div>
          {stepButton && <div className="mt-4 sm:hidden">{stepButton}</div>}
        </div>

        <ul className="mt-6 flex flex-wrap gap-2">
          <li>
            <StatusBadge
              tone="neutral"
              icon={CalendarCheck}
              label={`Pickup ${dateTime(pickupAt(booking))}`}
              size="md"
            />
          </li>
          <li>
            <StatusBadge tone="neutral" icon={CalendarX} label={`Return ${dateTime(returnAt(booking))}`} size="md" />
          </li>
          <li>
            <StatusBadge tone="neutral" icon={Clock} label={dayCount(tripDays(booking))} size="md" />
          </li>
          {driver && (
            <li>
              <StatusBadge tone="neutral" icon={SteeringWheel} label={`Driver: ${driver}`} size="md" />
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
