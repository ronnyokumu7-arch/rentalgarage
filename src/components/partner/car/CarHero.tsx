// src/components/partner/car/CarHero.tsx
// The top of a car's page: which car, what it's doing, what it earns.
import Link from "next/link";
import { ArrowRight, CarProfile } from "@phosphor-icons/react";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { CAR_STATE, formatDay, money } from "@/lib/partner/format";
import { newRateText, rateLabel } from "@/lib/partner/pay";
import type { PortalCarDetail } from "@/lib/partner/types";
import { bodyAndSeats } from "@/lib/fleet/body-types";

function HeroFact({ label, value, wrap = false }: { label: string; value: string; wrap?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-brand/70">{label}</p>
      <p className={`mt-1 text-lg font-bold text-on-brand ${wrap ? "leading-snug" : "truncate tabular-nums"}`}>
        {value}
      </p>
    </div>
  );
}

/** The car's state, readable on the brand gradient in light and dark mode. */
function StatePill({ label, live }: { label: string; live: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-on-brand/20 px-2.5 py-0.5 text-xs font-semibold text-on-brand">
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-on-brand/70" />}
        <span className="relative inline-flex h-2 w-2 rounded-full bg-on-brand" />
      </span>
      {label}
    </span>
  );
}

export default function CarHero({ car }: { car: PortalCarDetail }) {
  const state = CAR_STATE[car.state];
  return (
    <section className="relative min-w-0 overflow-hidden rounded-ui bg-gradient-brand p-6 shadow-card sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-on-brand/10 blur-3xl"
      />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-ui bg-on-brand/15 text-on-brand">
            <CarProfile size={32} weight="duotone" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold text-on-brand sm:text-3xl">
              {car.make} {car.model}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <PlateBadge plate={car.plate_number} />
              <span className="text-sm text-on-brand/80">
                {[String(car.year), bodyAndSeats(car.body_type, car.seats)].filter(Boolean).join(" · ")}
              </span>
              <StatePill label={state.label} live={car.state === "on_trip"} />
            </div>
          </div>
        </div>
        <Link
          href={`/partner/trips?car=${car.vehicle_id}`}
          className="group inline-flex items-center gap-2 self-start rounded-ui bg-on-brand/15 px-4 py-2.5 text-sm font-semibold text-on-brand transition-colors hover:bg-on-brand/25 focus-visible:focus-ring lg:self-auto"
        >
          See its trips
          <ArrowRight
            size={16}
            weight="bold"
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>
      <div
        className={`relative mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-on-brand/15 pt-6 ${
          car.personal_rate ? "sm:grid-cols-4" : "sm:grid-cols-3"
        }`}
      >
        <HeroFact label={rateLabel(car.rate_type)} value={money(car.daily_rate)} />
        {car.personal_rate && <HeroFact label="Personal use, a day" value={money(car.personal_rate)} />}
        <HeroFact label="With your agency since" value={formatDay(car.with_partner_since)} />
        <HeroFact
          label="Right now"
          value={
            car.waiting_for_contract
              ? "Starts earning once you both sign for it"
              : car.proposed_daily_rate
                ? newRateText(car.proposed_daily_rate, car.proposed_rate_type ?? car.rate_type)
                : state.line
          }
          wrap
        />
      </div>
    </section>
  );
}
