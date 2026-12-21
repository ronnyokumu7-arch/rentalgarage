// src/components/partner-contract/ContractCarSections.tsx
// The cars in a contract document: every car (contract), cars joining and new rates (add-on),
// or the car taken back (notice). Partner rates only, never the client price.
import { ArrowRight, CarProfile } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { contractMoney } from "@/lib/partner-contract/format";
import type { ContractCar, ContractKind, ContractTerms } from "@/lib/partner-contract/types";

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-[11px] font-bold uppercase tracking-widest text-ink-subtle">{children}</h3>;
}

function CarLine({ name, plate, children }: { name: string; plate: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <CarProfile size={18} weight="duotone" aria-hidden="true" className="shrink-0 text-ink-subtle" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-primary">{name}</p>
        <p className="text-xs text-ink-muted">{plate}</p>
      </div>
      {children}
    </li>
  );
}

const LIST = "divide-y divide-surface-border overflow-hidden rounded-2xl border border-surface-border";

function Rate({ value, muted = false }: { value: string; muted?: boolean }) {
  return (
    <p className={`shrink-0 text-sm tabular-nums ${muted ? "font-medium text-ink-muted line-through" : "font-bold text-ink-primary"}`}>
      {contractMoney(value)}
      {!muted && <span className="font-medium text-ink-muted"> /day</span>}
    </p>
  );
}

function CarList({ cars }: { cars: ContractCar[] }) {
  return (
    <ul className={LIST}>
      {cars.map((car) => (
        <CarLine key={car.plate} name={car.name} plate={car.plate}>
          <Rate value={car.daily_rate} />
        </CarLine>
      ))}
    </ul>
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
        {changes.length > 0 && (
          <section className="space-y-3">
            <SectionTitle>New daily rates</SectionTitle>
            <ul className={LIST}>
              {changes.map((car) => (
                <CarLine key={car.plate} name={car.name} plate={car.plate}>
                  <div className="flex shrink-0 items-center gap-2">
                    <Rate value={car.old_rate} muted />
                    <ArrowRight size={14} weight="bold" aria-hidden="true" className="text-ink-subtle" />
                    <Rate value={car.new_rate} />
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
      <SectionTitle>Cars and the Partner&apos;s daily rates</SectionTitle>
      {terms.cars.length > 0 ? (
        <CarList cars={terms.cars} />
      ) : (
        <p className="rounded-2xl border border-dashed border-surface-border px-5 py-4 text-sm text-ink-muted">
          No cars yet. Each car the Partner places with the Agency is added with its daily rate, agreed in writing by both sides.
        </p>
      )}
    </section>
  );
}
