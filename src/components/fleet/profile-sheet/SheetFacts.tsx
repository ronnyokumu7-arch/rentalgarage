// src/components/fleet/profile-sheet/SheetFacts.tsx
// The car's numbers (rates, deposit, mileage, next service), its insurance and
// which documents are on file.
import { CheckCircle, MinusCircle } from "@phosphor-icons/react/ssr";
import StatusBadge from "@/components/ui/StatusBadge";
import { coverLabel } from "@/lib/fleet/insurance";
import { insuranceState, isSet, kmToService, shillings } from "@/lib/fleet/profile-sheet";
import { formatDay } from "@/lib/format-date";
import { km } from "@/lib/km";
import { SERVICE_DUE_KM } from "@/lib/vehicle-profile/readiness";
import type { Vehicle } from "@/lib/types";

const tile = "rounded-ui border border-surface-border bg-surface px-3 py-2.5";
const tileLabel = "text-2xs font-semibold uppercase tracking-wider text-ink-subtle";
const tileValue = "mt-1 text-base font-bold tabular-nums text-ink-primary";
const tileHint = "mt-0.5 text-xs text-ink-muted";

function Money({ amount }: { amount: number | string | null | undefined }) {
  return (
    <p className={tileValue}>
      <span className="mr-1 text-2xs font-semibold text-ink-muted">KES</span>
      {shillings(amount)}
    </p>
  );
}

function Numbers({ vehicle }: { vehicle: Vehicle }) {
  const left = kmToService(vehicle);
  const serviceTone = left !== null && left <= SERVICE_DUE_KM ? "text-warning-text" : "text-ink-muted";
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className={tile}>
        <p className={tileLabel}>Daily rate</p>
        <Money amount={vehicle.daily_rate} />
        <p className={tileHint}>
          {isSet(vehicle.monthly_rate) ? `KES ${shillings(vehicle.monthly_rate)} a month` : "No monthly rate"}
        </p>
      </div>
      <div className={tile}>
        <p className={tileLabel}>Deposit</p>
        {isSet(vehicle.deposit_amount) ? (
          <>
            <Money amount={vehicle.deposit_amount} />
            <p className={tileHint}>Held apart from rent</p>
          </>
        ) : (
          <>
            <p className={tileValue}>None</p>
            <p className={tileHint}>No deposit asked</p>
          </>
        )}
      </div>
      <div className={tile}>
        <p className={tileLabel}>Mileage</p>
        <p className={tileValue}>{km(vehicle.current_mileage)}</p>
        <p className={tileHint}>Reading on file</p>
      </div>
      <div className={tile}>
        <p className={tileLabel}>Next service</p>
        {vehicle.next_service_km !== null && left !== null ? (
          <>
            <p className={tileValue}>{km(vehicle.next_service_km)}</p>
            <p className={`mt-0.5 text-xs ${serviceTone}`}>
              {left > 0 ? `${km(left)} to go` : `Overdue by ${km(-left)}`}
            </p>
          </>
        ) : (
          <>
            <p className={tileValue}>Not set</p>
            <p className={tileHint}>Add it in Edit</p>
          </>
        )}
      </div>
    </div>
  );
}

function Insurance({ vehicle }: { vehicle: Vehicle }) {
  const state = insuranceState(vehicle);
  const cover = coverLabel(vehicle.insurance_cover);
  const who = [vehicle.insurance_company, cover].filter(Boolean).join(" · ");
  const excess = isSet(vehicle.excess_amount)
    ? `excess KES ${shillings(vehicle.excess_amount)}`
    : isSet(vehicle.excess_percent)
      ? `excess ${Number(vehicle.excess_percent)}%`
      : null;
  const until = vehicle.insurance_expiry ? `Expires ${formatDay(vehicle.insurance_expiry)}` : "Expiry date not added";
  return (
    <div className={`${tile} mt-2 flex items-center justify-between gap-3`}>
      <div className="min-w-0">
        <p className={tileLabel}>Insurance</p>
        <p className="mt-1 truncate text-sm font-semibold text-ink-primary">{who || "Insurer not added"}</p>
        <p className={tileHint}>{[until, excess].filter(Boolean).join(" · ")}</p>
      </div>
      <StatusBadge label={state.label} tone={state.tone} size="sm" dot={false} className="shrink-0" />
    </div>
  );
}

function Documents({ vehicle }: { vehicle: Vehicle }) {
  const docs = [
    { label: "Insurance", on: Boolean(vehicle.insurance_doc) },
    { label: "Inspection", on: Boolean(vehicle.inspection_doc) },
    { label: "Service", on: Boolean(vehicle.service_doc) },
  ];
  return (
    <ul className="mt-2 grid grid-cols-3 gap-2" aria-label="Documents on file">
      {docs.map((d) => (
        <li
          key={d.label}
          className={`flex items-center gap-1.5 rounded-ui border border-surface-border px-2 py-2 text-xs font-semibold ${
            d.on ? "text-ink-secondary" : "text-ink-subtle"
          }`}
        >
          {d.on ? (
            <CheckCircle size={16} weight="fill" aria-hidden="true" className="shrink-0 text-success-text" />
          ) : (
            <MinusCircle size={16} aria-hidden="true" className="shrink-0 text-ink-faint" />
          )}
          <span className="truncate">{d.label}</span>
          <span className="sr-only">{d.on ? "on file" : "missing"}</span>
        </li>
      ))}
    </ul>
  );
}

export default function SheetFacts({ vehicle }: { vehicle: Vehicle }) {
  return (
    <>
      <Numbers vehicle={vehicle} />
      <Insurance vehicle={vehicle} />
      <Documents vehicle={vehicle} />
    </>
  );
}
