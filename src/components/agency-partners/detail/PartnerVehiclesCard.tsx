// src/components/agency-partners/detail/PartnerVehiclesCard.tsx
// The partner's cars with their daily rate. Cars can be assigned before the contract is
// signed: they are listed in it and only start earning once both sides have signed.
// After signing, new cars and new rates wait for an add-on the partner signs.
"use client";

import { Car, Plus } from "@phosphor-icons/react";
import ActionMenu from "@/components/ui/ActionMenu";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { formatDay, money, rateText } from "@/lib/agency-partners/format";
import type { AssignedVehicle } from "@/lib/agency-partners/types";

interface PartnerVehiclesCardProps {
  vehicles: AssignedVehicle[];
  /** The partnership is signed and running. */
  live: boolean;
  /** A signed contract governs the partnership: new cars and rates wait for an add-on. */
  underContract: boolean;
  /** Why cars can't change right now (e.g. a contract out for signature), or null. */
  blockedReason: string | null;
  dialogs: PartnerDialogs;
}

interface RowProps {
  vehicle: AssignedVehicle;
  locked: boolean;
  underContract: boolean;
  dialogs: PartnerDialogs;
}

function VehicleRow({ vehicle, locked, underContract, dialogs }: RowProps) {
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui border border-surface-border bg-surface-hover">
        <Car size={18} className="text-ink-subtle" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-primary">
          {vehicle.plate_number}
          <span className="font-normal text-ink-muted">
            {" "}
            · {vehicle.year} {vehicle.make} {vehicle.model}
          </span>
        </p>
        {vehicle.waiting_for_contract ? (
          <div className="mt-1">
            <StatusBadge
              label={underContract ? "Waiting for add-on" : "Waiting for contract"}
              tone="warning"
              size="sm"
              dot={false}
            />
          </div>
        ) : vehicle.proposed_daily_rate ? (
          <p className="text-xs text-warning-text">
            New rate {rateText(vehicle.proposed_daily_rate, vehicle.proposed_rate_type ?? vehicle.rate_type)} waits for
            the partner&apos;s signature
          </p>
        ) : (
          <p className="text-xs text-ink-muted">With partner since {formatDay(vehicle.assigned_at)}</p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-bold text-ink-primary">{money(vehicle.daily_rate)}</p>
        <p className="text-xs text-ink-muted">{vehicle.rate_type === "monthly" ? "a month" : "per day"}</p>
        {vehicle.rate_type === "monthly" && vehicle.personal_rate && (
          <p
            className="text-xs text-ink-subtle"
            title={vehicle.personal_rate_set ? undefined : "5% of the monthly pay"}
          >
            Personal use {money(vehicle.personal_rate)}/day
          </p>
        )}
      </div>
      <ActionMenu
        items={[
          { label: "Change pay", disabled: locked, onClick: () => dialogs.open({ kind: "rate", vehicle }) },
          {
            label: "Take back car",
            variant: "danger",
            disabled: locked,
            onClick: () => dialogs.open({ kind: "remove", vehicle }),
          },
        ]}
      />
    </li>
  );
}

export default function PartnerVehiclesCard({
  vehicles,
  live,
  underContract,
  blockedReason,
  dialogs,
}: PartnerVehiclesCardProps) {
  const locked = blockedReason !== null;
  const assign = (
    <button
      type="button"
      onClick={() => dialogs.open({ kind: "assign" })}
      disabled={locked}
      title={blockedReason ?? undefined}
      className="btn-primary rounded-ui px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Plus size={14} weight="bold" aria-hidden="true" />
      Assign car
    </button>
  );
  const waiting = vehicles.filter((v) => v.waiting_for_contract).length;

  return (
    <SectionCard
      title="Cars"
      subtitle={`${vehicles.length} ${vehicles.length === 1 ? "car" : "cars"} · rates are what the partner earns`}
      icon={Car}
      actions={assign}
    >
      {vehicles.length === 0 ? (
        <EmptyState
          compact
          icon={Car}
          title="No cars yet"
          description={
            underContract
              ? "Assign the cars this partner owns. Each one starts earning once you both sign an add-on for it."
              : live
                ? "Assign the cars this partner owns. They start earning from each car's next trip."
                : "Assign the cars this partner owns, including ones already in your fleet. They're listed in the contract and start earning from their first trip after it's signed."
          }
        />
      ) : (
        <div className="space-y-3">
          {(waiting > 0 || blockedReason) && (
            <p className="rounded-ui border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning-text">
              {blockedReason ??
                `${waiting === 1 ? "This car earns" : "These cars earn"} nothing until ${
                  underContract ? "an add-on listing them is signed" : "the contract is signed"
                }. Their trips before that stay with your agency.`}
            </p>
          )}
          <ul className="-mb-3 divide-y divide-surface-border">
            {vehicles.map((v) => (
              <VehicleRow
                key={v.assignment_id}
                vehicle={v}
                locked={locked}
                underContract={underContract}
                dialogs={dialogs}
              />
            ))}
          </ul>
        </div>
      )}
    </SectionCard>
  );
}
