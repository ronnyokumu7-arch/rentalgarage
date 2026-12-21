// src/components/partner/car/CarHero.tsx
// The top of a car's page: which car, what it's doing, what it earns.
import Link from "next/link";
import { ArrowRight, CarProfile } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import { CAR_STATE, formatDay, money } from "@/lib/partner/format";
import type { PortalCarDetail } from "@/lib/partner/types";

function HeroFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-on-brand/70">{label}</p>
      <p className="mt-1 truncate text-lg font-bold tabular-nums text-on-brand">{value}</p>
    </div>
  );
}

export default function CarHero({ car }: { car: PortalCarDetail }) {
  const state = CAR_STATE[car.state];
  return (
    <section className="relative min-w-0 overflow-hidden rounded-3xl bg-gradient-brand p-6 shadow-card sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-on-brand/10 blur-3xl" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-on-brand/15 text-on-brand">
            <CarProfile size={32} weight="duotone" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold text-on-brand sm:text-3xl">
              {car.make} {car.model}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="plate-number rounded-md bg-on-brand px-2 py-0.5 text-xs font-bold text-ink-primary">
                {car.plate_number}
              </span>
              <span className="text-sm text-on-brand/80">{car.year}</span>
              <Badge variant={state.variant} size="sm" dot pulse={car.state === "on_trip"}>
                {state.label}
              </Badge>
            </div>
          </div>
        </div>
        <Link
          href={`/partner/trips?car=${car.vehicle_id}`}
          className="group inline-flex items-center gap-2 self-start rounded-xl bg-on-brand/15 px-4 py-2.5 text-sm font-semibold text-on-brand transition-colors hover:bg-on-brand/25 focus-visible:focus-ring lg:self-auto"
        >
          See its trips
          <ArrowRight size={16} weight="bold" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="relative mt-8 grid grid-cols-2 gap-6 border-t border-on-brand/15 pt-6 sm:grid-cols-3">
        <HeroFact label="You earn per day" value={money(car.daily_rate)} />
        <HeroFact label="With your agency since" value={formatDay(car.with_partner_since)} />
        <HeroFact label="Right now" value={state.line} />
      </div>
    </section>
  );
}
