// src/components/client-profile/ClientInfoCards.tsx
// A client's details, driving and emergency contact. Each pen opens the existing edit window.
import { AddressBook, IdentificationCard, Phone, SteeringWheel } from "@phosphor-icons/react";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { displayDate, displayPhone } from "@/lib/client-profile/format";
import { LICENCE_WARNING_DAYS } from "@/lib/client-profile/readiness";
import { daysUntil } from "@/lib/vehicle-profile/readiness";
import type { Client } from "@/lib/types";

const ARRANGEMENT: Record<string, string> = {
  self_drive: "Self drive",
  own_driver: "Their own driver",
  chauffeur: "Your chauffeur",
  pending: "Not chosen yet",
};

export function ClientDetailsCard({ client, onEdit }: { client: Client; onEdit?: () => void }) {
  const c = client;
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={IdentificationCard}
        title="Details"
        description="Who they are and how to reach them."
        action={onEdit ? <EditDetailsButton label="Edit details" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Name" value={[c.first_name, c.last_name].filter(Boolean).join(" ") || c.full_name} />
          <ProfileFact label="Phone" value={displayPhone(c.phone)} />
          <ProfileFact label="Email" value={c.email} />
          <ProfileFact label={c.id_type === "passport" ? "Passport" : "ID number"} value={c.id_number} />
          <ProfileFact label="KRA PIN" value={c.tax_pin} />
          <ProfileFact label="Home" value={c.residential_address} />
          <ProfileFact label="Work" value={c.work_address} />
          <ProfileFact label="Client portal" value={c.is_portal_user ? "Set up" : null} />
        </dl>
      </PortalCard>
    </div>
  );
}

export function ClientDrivingCard({ client, onEdit }: { client: Client; onEdit?: () => void }) {
  const c = client;
  const days = daysUntil(c.dl_expiry);
  const expiry = displayDate(c.dl_expiry);
  const selfDrive = c.driving_arrangement === "self_drive";
  return (
    <div id="driving" className="scroll-mt-24">
      <PortalCard
        icon={SteeringWheel}
        title="Driving"
        description="Who drives, and their licence."
        action={onEdit ? <EditDetailsButton label="Edit driving" onClick={onEdit} /> : undefined}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Who drives" value={ARRANGEMENT[c.driving_arrangement] ?? null} />
          {selfDrive && (
            <>
              <ProfileFact label="Licence number" value={c.dl_number} />
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="shrink-0 text-sm text-ink-muted">Licence ends</dt>
                <dd className="flex min-w-0 items-center gap-2 text-sm">
                  {days !== null && days <= LICENCE_WARNING_DAYS && (
                    <StatusBadge
                      tone="warning"
                      label={days < 0 ? "Expired" : `${days} day${days === 1 ? "" : "s"} left`}
                      dot={false}
                    />
                  )}
                  <span className={expiry ? "font-semibold text-ink-primary" : "text-ink-muted"}>
                    {expiry ?? "Not added"}
                  </span>
                </dd>
              </div>
              <ProfileFact label="Licence issued" value={displayDate(c.dl_issued_date)} />
            </>
          )}
          {c.driving_arrangement === "own_driver" && (
            <>
              <ProfileFact label="Driver" value={c.driver?.full_name} />
              <ProfileFact label="Driver's phone" value={displayPhone(c.driver?.phone)} />
              <ProfileFact label="Driver's licence" value={c.driver?.dl_number} />
              <ProfileFact label="Driver's licence ends" value={displayDate(c.driver?.dl_expiry)} />
            </>
          )}
        </dl>
      </PortalCard>
    </div>
  );
}

export function ClientEmergencyCard({ client, onEdit }: { client: Client; onEdit?: () => void }) {
  const phone = displayPhone(client.next_of_kin_phone);
  return (
    <div id="emergency" className="scroll-mt-24">
      <PortalCard
        icon={AddressBook}
        title="Emergency contact"
        description="Who to call if something happens on a trip."
        action={onEdit ? <EditDetailsButton label="Edit emergency contact" onClick={onEdit} /> : undefined}
      >
        {client.next_of_kin_name || phone ? (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-primary">
                {client.next_of_kin_name || "Name not added"}
              </p>
              <p className="text-sm text-ink-muted">{phone ?? "Phone not added"}</p>
            </div>
            {phone && (
              <a
                href={`tel:${client.next_of_kin_phone}`}
                aria-label={`Call ${client.next_of_kin_name || "emergency contact"}`}
                className="flex h-9 w-9 items-center justify-center rounded-ui border border-surface-border text-ink-muted transition-colors hover:bg-surface-hover hover:text-primary"
              >
                <Phone size={18} weight="bold" aria-hidden="true" />
              </a>
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-muted">No emergency contact yet.</p>
        )}
      </PortalCard>
    </div>
  );
}
