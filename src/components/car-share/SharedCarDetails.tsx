// src/components/car-share/SharedCarDetails.tsx
// Under the photos: the car's name and facts, the price card (or "Price on
// request"), the services on offer and what comes with the car.
import { AirplaneTilt, CheckCircle, SteeringWheel } from "@phosphor-icons/react/ssr";
import type { SharedCar } from "@/lib/api/carShare";
import { carFacts, carName, kes } from "@/lib/car-share/format";

/** Small caption above a block, as on the car sheet. */
const caption = "text-2xs font-semibold uppercase tracking-wider text-ink-subtle";

export default function SharedCarDetails({ view }: { view: SharedCar }) {
  const { car, prices } = view;
  const facts = carFacts(car);
  const extras = [
    prices?.monthly_rate ? { label: "Monthly", value: kes(prices.monthly_rate) } : null,
    prices?.chauffeur_daily_rate
      ? { label: "With a driver", value: `${kes(prices.chauffeur_daily_rate)} a day` }
      : null,
    prices?.deposit ? { label: "Deposit", value: kes(prices.deposit) } : null,
  ].filter((x): x is { label: string; value: string | null } => Boolean(x));

  return (
    <div className="mt-5 space-y-5">
      <div>
        {/* A <p>: headings are reserved for page structure, and this reads as a product title. */}
        <p className="font-display text-2xl font-bold tracking-tight text-ink-primary">
          {carName(car)} <span className="text-base font-semibold text-ink-muted">{car.year}</span>
        </p>
        {facts.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {facts.map((f) => (
              <li
                key={f}
                className="rounded-ui border border-surface-border bg-surface px-2 py-0.5 text-xs font-medium text-ink-secondary"
              >
                {f}
              </li>
            ))}
          </ul>
        )}
      </div>

      <section className="rounded-ui border border-surface-border bg-surface p-4 shadow-card">
        {view.ask_for_price || !prices?.daily_rate ? (
          <>
            <p className={caption}>Price</p>
            <p className="mt-1 font-display text-xl font-bold text-ink-primary">Price on request</p>
            <p className="mt-0.5 text-sm text-ink-muted">Ask {view.agency.name} for a quote for your dates.</p>
          </>
        ) : (
          <>
            <p className={caption}>Daily rate</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-bold tracking-tight text-ink-primary">
                {kes(prices.daily_rate)}
              </span>
              <span className="text-sm font-medium text-ink-muted">a day</span>
            </p>
            {extras.length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-surface-border pt-3">
                {extras.map((x) => (
                  <div key={x.label}>
                    <dt className="text-xs text-ink-muted">{x.label}</dt>
                    <dd className="text-sm font-semibold text-ink-primary">{x.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </section>

      {(car.airport_transfer || car.with_driver) && (
        <ul className="flex flex-wrap gap-2">
          {car.with_driver && (
            <li className="inline-flex items-center gap-1.5 rounded-ui bg-primary-muted px-2.5 py-1 text-xs font-semibold text-primary-text">
              <SteeringWheel size={14} weight="bold" aria-hidden="true" />
              Driver available
            </li>
          )}
          {car.airport_transfer && (
            <li className="inline-flex items-center gap-1.5 rounded-ui bg-primary-muted px-2.5 py-1 text-xs font-semibold text-primary-text">
              <AirplaneTilt size={14} weight="bold" aria-hidden="true" />
              Airport transfers
            </li>
          )}
        </ul>
      )}

      {car.features.length > 0 && (
        <section>
          <p className={caption}>Comes with</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
            {car.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-ink-secondary">
                <CheckCircle size={16} weight="fill" className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
