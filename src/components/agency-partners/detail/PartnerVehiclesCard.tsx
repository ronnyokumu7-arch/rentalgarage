// src/components/agency-partners/detail/PartnerVehiclesCard.tsx
// The partner's cars with their daily rate. Cars can be assigned before the contract is
// signed: they are listed in it and only start earning once both sides have signed.
"use client";

import { Car, Plus } from "@phosphor-icons/react";
import ActionMenu from "@/components/ui/ActionMenu";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { formatDay, money } from "@/lib/agency-partners/format";
import type { AssignedVehicle } from "@/lib/agency-partners/types";

interface PartnerVehiclesCardProps {
  vehicles: AssignedVehicle[];
  /** The partnership is signed and running. */
  live: boolean;
  /** Why cars can't change right now (e.g. a contract out for signature), or null. */
  blockedReason: string | null;
  dialogs: PartnerDialogs;
}

function VehicleRow({ vehicle, locked, dialogs }: { vehicle: AssignedVehicle; locked: boolean; dialogs: PartnerDialogs }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-surface-border bg-surface-hover">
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
            <Badge variant="warning" size="xs">Waiting for contract</Badge>
          </div>
        ) : (
          <p className="text-xs text-ink-muted">With partner since {formatDay(vehicle.assigned_at)}</p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-bold text-ink-primary">{money(vehicle.daily_rate)}</p>
        <p className="text-xs text-ink-muted">per day</p>
      </div>
      <ActionMenu
        items={[
          { label: "Change rate", disabled: locked, onClick: () => dialogs.open({ kind: "rate", vehicle }) },
          { label: "Take back car", variant: "danger", disabled: locked, onClick: () => dialogs.open({ kind: "remove", vehicle }) },
        ]}
      />
    </li>
  );
}

export default function PartnerVehiclesCard({ vehicles, live, blockedReason, dialogs }: PartnerVehiclesCardProps) {
  const locked = blockedReason !== null;
  const assign = (
    <button
      type="button"
      onClick={() => dialogs.open({ kind: "assign" })}
      disabled={locked}
      title={blockedReason ?? undefined}
      className="btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Plus size={14} weight="bold" aria-hidden="true" />
      Assign car
    </button>
  );
  const waiting = vehicles.filter((v) => v.waiting_for_contract).length;

  return (
    <SectionCard
      title="Cars"
      subtitle={`${vehicles.length} ${vehicles.length === 1 ? "car" : "cars"} · daily rates are what the partner earns`}
      icon={Car}
      actions={assign}
    >
      {vehicles.length === 0 ? (
        <EmptyState
          compact
          icon={Car}
          title="No cars yet"
          description={
            live
              ? "Assign the cars this partner owns. They start earning from each car's next trip."
              : "Assign the cars this partner owns, including ones already in your fleet. They're listed in the contract and start earning from their first trip after it's signed."
          }
        />
      ) : (
        <div className="space-y-3">
          {(waiting > 0 || blockedReason) && (
            <p className="rounded-lg border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning-text">
              {blockedReason ??
                `${waiting === 1 ? "This car earns" : "These cars earn"} nothing until the contract is signed. Their trips before that stay with your agency.`}
            </p>
          )}
          <ul className="-mb-3 divide-y divide-surface-border">
            {vehicles.map((v) => (
              <VehicleRow key={v.assignment_id} vehicle={v} locked={locked} dialogs={dialogs} />
            ))}
          </ul>
        </div>
      )}
    </SectionCard>
  );
}
