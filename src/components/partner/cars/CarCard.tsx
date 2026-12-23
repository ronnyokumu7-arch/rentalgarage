// src/components/partner/cars/CarCard.tsx
// One of the partner's cars: what it's doing now and what it has earned.
import Link from "next/link";
import { CarProfile, MapPin, Signature } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { CAR_STATE, dueBackText, formatDay, money } from "@/lib/partner/format";
import { newRateText, rateLabel } from "@/lib/partner/pay";
import type { PortalCar } from "@/lib/partner/types";

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{label}</p>
      <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-ink-primary">{value}</p>
    </div>
  );
}

function StatusLine({ car }: { car: PortalCar }) {
  if (car.waiting_for_contract) {
    return (
      <p className="flex min-w-0 items-center gap-1.5 text-sm text-warning-text">
        <Signature size={15} weight="bold" className="shrink-0" aria-hidden="true" />
        <span className="truncate">Starts earning once you both sign for it</span>
      </p>
    );
  }
  const trip = car.current_trip;
  if (car.state === "on_trip" && trip) {
    const due = dueBackText(trip.due_back_at);
    return (
      <p className="flex min-w-0 items-center gap-1.5 text-sm text-ink-secondary">
        <MapPin size={15} weight="fill" className="shrink-0 text-success" aria-hidden="true" />
        <span className="truncate">
          {trip.destination ?? "Out with a client"}
          {due && <span className="text-ink-muted"> · {due}</span>}
        </span>
      </p>
    );
  }
  if (car.proposed_daily_rate) {
    return (
      <p className="flex min-w-0 items-center gap-1.5 text-sm text-warning-text">
        <Signature size={15} weight="bold" className="shrink-0" aria-hidden="true" />
        <span className="truncate">
          {newRateText(car.proposed_daily_rate, car.proposed_rate_type ?? car.rate_type)}
        </span>
      </p>
    );
  }
  return <p className="truncate text-sm text-ink-muted">{CAR_STATE[car.state].line}</p>;
}

export default function CarCard({ car, detailed = false }: { car: PortalCar; detailed?: boolean }) {
  const state = CAR_STATE[car.state];
  return (
    <Link
      href={`/partner/cars/${car.vehicle_id}`}
      className="group flex min-w-0 flex-col gap-5 rounded-ui border border-surface-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:focus-ring"
      aria-label={`${car.year} ${car.make} ${car.model}, ${car.plate_number}: open its page`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary transition-colors group-hover:bg-primary-muted">
            <CarProfile size={24} weight="duotone" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-primary">
              {car.make} {car.model}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <PlateBadge plate={car.plate_number} />
              <span className="text-xs text-ink-subtle">{car.year}</span>
            </div>
          </div>
        </div>
        <StatusBadge label={state.label} tone={state.tone} size="sm" pulse={car.state === "on_trip"} />
      </div>

      <StatusLine car={car} />

      <div className="grid grid-cols-2 gap-4 border-t border-surface-border pt-4">
        <Figure label="This cycle" value={money(car.earned_this_cycle)} />
        <Figure label={rateLabel(car.rate_type)} value={money(car.daily_rate)} />
        {detailed && <Figure label="Earned in total" value={money(car.earned_total)} />}
        {detailed && <Figure label="Trips" value={String(car.trips_total)} />}
        {detailed && car.personal_rate && <Figure label="Personal use, a day" value={money(car.personal_rate)} />}
      </div>

      {detailed && (
        <p className="-mt-2 text-xs text-ink-subtle">With your agency since {formatDay(car.with_partner_since)}</p>
      )}
    </Link>
  );
}
