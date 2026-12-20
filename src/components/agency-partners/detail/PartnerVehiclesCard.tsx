// src/components/agency-partners/detail/PartnerVehiclesCard.tsx
// The partner's cars with their daily rate. Assigning needs a live agreement.
"use client";

import { Car, Plus } from "@phosphor-icons/react";
import ActionMenu from "@/components/ui/ActionMenu";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { formatDay, money } from "@/lib/agency-partners/format";
import type { AssignedVehicle } from "@/lib/agency-partners/types";

interface PartnerVehiclesCardProps {
  vehicles: AssignedVehicle[];
  canAssign: boolean;
  dialogs: PartnerDialogs;
}

function VehicleRow({ vehicle, dialogs }: { vehicle: AssignedVehicle; dialogs: PartnerDialogs }) {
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
        <p className="text-xs text-ink-muted">With partner since {formatDay(vehicle.assigned_at)}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-bold text-ink-primary">{money(vehicle.daily_rate)}</p>
        <p className="text-xs text-ink-muted">per day</p>
      </div>
      <ActionMenu
        items={[
          { label: "Change rate", onClick: () => dialogs.open({ kind: "rate", vehicle }) },
          { label: "Take back car", variant: "danger", onClick: () => dialogs.open({ kind: "remove", vehicle }) },
        ]}
      />
    </li>
  );
}

export default function PartnerVehiclesCard({ vehicles, canAssign, dialogs }: PartnerVehiclesCardProps) {
  const assign = (
    <button
      type="button"
      onClick={() => dialogs.open({ kind: "assign" })}
      disabled={!canAssign}
      title={canAssign ? undefined : "Activate the agreement first"}
      className="btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Plus size={14} weight="bold" aria-hidden="true" />
      Assign car
    </button>
  );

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
            canAssign
              ? "Assign the cars this partner owns. They start earning from each car's next trip."
              : "Activate the agreement first, then assign the partner's cars."
          }
        />
      ) : (
        <ul className="-my-3 divide-y divide-surface-border">
          {vehicles.map((v) => (
            <VehicleRow key={v.assignment_id} vehicle={v} dialogs={dialogs} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
