// src/components/vehicle-profile/VehicleDetailsCard.tsx
// The car's facts. The pen opens the existing edit window.
import { IdentificationBadge } from "@phosphor-icons/react";
import { format } from "date-fns";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import { coverLabel, excessText } from "@/lib/fleet/insurance";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { bodyAndSeats } from "@/lib/fleet/body-types";
import { formatMoney, formatPlate } from "@/lib/fleet/constants";
import type { Vehicle } from "@/lib/types";

export default function VehicleDetailsCard({ vehicle, onEdit }: { vehicle: Vehicle; onEdit?: () => void }) {
  const v = vehicle;
  const extras = [
    v.supports_airport_transfer
      ? `Airport transfers${v.airport_transfer_base_rate ? ` from ${formatMoney(v.airport_transfer_base_rate)}` : ""}`
      : null,
    v.supports_wedding_service
      ? `Weddings${v.wedding_base_rate ? ` from ${formatMoney(v.wedding_base_rate)}` : ""}`
      : null,
  ].filter(Boolean) as string[];

  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={IdentificationBadge}
        title="Details"
        description="What the car is, what it costs and when it's next serviced."
        action={onEdit ? <EditDetailsButton label="Edit car details" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Car" value={`${v.make} ${v.model}, ${v.year}`} />
          <ProfileFact label="Plate" value={formatPlate(v.plate_number)} />
          <ProfileFact label="Body and seats" value={bodyAndSeats(v.body_type, v.seats)} />
          <ProfileFact label="Daily rate" value={Number(v.daily_rate) > 0 ? formatMoney(v.daily_rate) : null} />
          <ProfileFact
            label="Deposit"
            value={Number(v.deposit_amount ?? 0) > 0 ? formatMoney(Number(v.deposit_amount)) : "None"}
          />
          <ProfileFact label="Mileage" value={`${v.current_mileage.toLocaleString()} km`} />
          <ProfileFact
            label="Next service"
            value={v.next_service_km !== null ? `${v.next_service_km.toLocaleString()} km` : null}
          />
          <ProfileFact
            label="Insurer"
            value={[v.insurance_company, coverLabel(v.insurance_cover)].filter(Boolean).join(" · ") || null}
          />
          <ProfileFact label="Excess" value={excessText(v) ?? "None"} />
          <ProfileFact label="Insurance policy" value={v.insurance_number} />
          <ProfileFact
            label="Insurance ends"
            value={v.insurance_expiry ? format(new Date(v.insurance_expiry), "d MMM yyyy") : null}
          />
          <ProfileFact label="VIN" value={v.vin} />
          {extras.length > 0 && <ProfileFact label="Also offered for" value={extras.join(" · ")} />}
        </dl>
        {v.features && v.features.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Features">
            {v.features.map((f) => (
              <li key={f}>
                <StatusBadge tone="neutral" label={f} dot={false} size="md" />
              </li>
            ))}
          </ul>
        )}
        {v.notes && <p className="mt-4 rounded-ui bg-surface-sunken px-3 py-2 text-sm text-ink-secondary">{v.notes}</p>}
      </PortalCard>
    </div>
  );
}
