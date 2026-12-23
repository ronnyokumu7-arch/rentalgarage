// src/components/partner-contract/ContractCarSections.tsx
// The cars in a contract document: every car (contract), cars joining, new rates and a lease
// renewal (add-on), or the car taken back (notice). Partner rates only, never the client price.
import { ArrowRight, CalendarCheck, CarProfile } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { contractDay, contractMoney } from "@/lib/partner-contract/format";
import type {
  ContractCar,
  ContractKind,
  ContractRateType,
  ContractRenewal,
  ContractTerms,
} from "@/lib/partner-contract/types";

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-bold uppercase tracking-widest text-ink-subtle">{children}</h3>;
}

function CarLine({
  name,
  plate,
  personal,
  children,
}: {
  name: string;
  plate: string;
  personal?: string | null;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <CarProfile size={18} weight="duotone" aria-hidden="true" className="shrink-0 text-ink-subtle" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-primary">{name}</p>
        <p className="text-xs text-ink-muted">
          {plate}
          {personal && <> · personal use {contractMoney(personal)} a day</>}
        </p>
      </div>
      {children}
    </li>
  );
}

const LIST = "divide-y divide-surface-border overflow-hidden rounded-ui border border-surface-border";

function Rate({ value, type, muted = false }: { value: string; type?: ContractRateType; muted?: boolean }) {
  return (
    <p
      className={`shrink-0 text-sm tabular-nums ${muted ? "font-medium text-ink-muted line-through" : "font-bold text-ink-primary"}`}
    >
      {contractMoney(value)}
      <span className="font-medium text-ink-muted"> {type === "monthly" ? "/month" : "/day"}</span>
    </p>
  );
}

function CarList({ cars }: { cars: ContractCar[] }) {
  return (
    <ul className={LIST}>
      {cars.map((car) => (
        <CarLine key={car.plate} name={car.name} plate={car.plate} personal={car.personal_rate}>
          <Rate value={car.daily_rate} type={car.rate_type} />
        </CarLine>
      ))}
    </ul>
  );
}

function Renewal({ renewal }: { renewal: ContractRenewal }) {
  return (
    <section className="space-y-3">
      <SectionTitle>Lease renewed</SectionTitle>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-ui border border-surface-border px-5 py-4">
        <CalendarCheck size={18} weight="duotone" aria-hidden="true" className="shrink-0 text-primary" />
        <p className="text-sm text-ink-muted">
          Was due to end{" "}
          <span className="font-semibold text-ink-secondary line-through">{contractDay(renewal.old_ends_on)}</span>
        </p>
        <ArrowRight size={14} weight="bold" aria-hidden="true" className="text-ink-subtle" />
        <p className="text-sm text-ink-primary">
          Now runs {renewal.lease_months} {renewal.lease_months === 1 ? "more month" : "more months"}, to{" "}
          <span className="font-bold">{contractDay(renewal.ends_on)}</span>
        </p>
      </div>
    </section>
  );
}

export default function ContractCarSections({ terms, kind }: { terms: ContractTerms; kind: ContractKind }) {
  if (kind === "notice") {
    return (
      <section className="space-y-3">
        <SectionTitle>Car taken back</SectionTitle>
        <CarList cars={terms.removed_cars ?? []} />
      </section>
    );
  }

  if (kind === "addendum") {
    const changes = terms.rate_changes ?? [];
    return (
      <>
        {terms.renewal && <Renewal renewal={terms.renewal} />}
        {changes.length > 0 && (
          <section className="space-y-3">
            <SectionTitle>New rates</SectionTitle>
            <ul className={LIST}>
              {changes.map((car) => (
                <CarLine key={car.plate} name={car.name} plate={car.plate} personal={car.new_personal_rate}>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                    <Rate value={car.old_rate} type={car.old_rate_type} muted />
                    <ArrowRight size={14} weight="bold" aria-hidden="true" className="text-ink-subtle" />
                    <Rate value={car.new_rate} type={car.new_rate_type} />
                  </div>
                </CarLine>
              ))}
            </ul>
          </section>
        )}
        {terms.cars.length > 0 && (
          <section className="space-y-3">
            <SectionTitle>Cars joining the partnership</SectionTitle>
            <CarList cars={terms.cars} />
          </section>
        )}
      </>
    );
  }

  return (
    <section className="space-y-3">
      <SectionTitle>Cars and the Partner&apos;s rates</SectionTitle>
      {terms.cars.length > 0 ? (
        <CarList cars={terms.cars} />
      ) : (
        <p className="rounded-ui border border-dashed border-surface-border px-5 py-4 text-sm text-ink-muted">
          No cars yet. Each car the Partner places with the Agency is added with its rate, agreed in writing by both
          sides.
        </p>
      )}
    </section>
  );
}
