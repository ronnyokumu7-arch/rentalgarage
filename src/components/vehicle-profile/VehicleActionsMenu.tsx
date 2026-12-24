// src/components/vehicle-profile/VehicleActionsMenu.tsx
// The "⋮" menu on a car's page: edit, mileage, garage, archive and so on.
// Uses the shared profile menu, so it looks the same as everywhere else and
// never opens off the edge of a phone screen.
"use client";

import { Car } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import ProfileMenu, { type ProfileMenuItem } from "@/components/my-profile/ProfileMenu";
import type { RowAction } from "@/components/ui/CardGrid";
import type { Vehicle } from "@/lib/types";

export default function VehicleActionsMenu({
  vehicle,
  actions,
  lead = [],
}: {
  vehicle: Vehicle;
  actions: RowAction<Vehicle>[];
  /** Items placed first, e.g. "New booking" on phones. */
  lead?: ProfileMenuItem[];
}) {
  if (actions.length === 0 && lead.length === 0) return null;
  const items: ProfileMenuItem[] = [
    ...lead,
    ...actions.map((a) => ({
      icon: (a.icon ?? Car) as Icon,
      label: a.label,
      danger: a.variant === "danger",
      disabled: a.disabled,
      onClick: () => a.onClick(vehicle),
    })),
  ];
  return <ProfileMenu label="Car actions" items={items} />;
}
