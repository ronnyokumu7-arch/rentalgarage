// src/components/client-portal/profile/OwnInfoCards.tsx
// A client's own details: what the agency keeps (read-only) and what they can change themselves.
import { AddressBook, IdentificationCard, LockSimple } from "@phosphor-icons/react";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import PortalCard from "@/components/partner/shared/PortalCard";
import { displayPhone } from "@/lib/client-profile/format";
import type { PortalClient } from "@/lib/api/clients";

const ARRANGEMENT: Record<string, string> = {
  self_drive: "You drive yourself",
  own_driver: "You bring your own driver",
  chauffeur: "A chauffeur drives you",
};

export function OwnDetailsCard({ client, agency }: { client: PortalClient; agency: string }) {
  const c = client;
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard icon={IdentificationCard} title="Your details" description={`What ${agency} has on file for you.`}>
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Name" value={[c.first_name, c.last_name].filter(Boolean).join(" ") || c.full_name} />
          <ProfileFact label="Phone" value={displayPhone(c.phone)} />
          <ProfileFact label={c.id_type === "passport" ? "Passport" : "ID number"} value={c.id_number} />
          <ProfileFact
            label="How you travel"
            value={c.driving_arrangement ? (ARRANGEMENT[c.driving_arrangement] ?? null) : null}
          />
        </dl>
        <p className="mt-4 flex items-start gap-2 rounded-ui bg-surface-sunken px-3 py-2.5 text-xs text-ink-muted">
          <LockSimple size={14} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0" />
          Only {agency} can change these. Contact them if something is wrong.
        </p>
      </PortalCard>
    </div>
  );
}

export function OwnContactCard({ client, onEdit }: { client: PortalClient; onEdit: () => void }) {
  const c = client;
  return (
    <div id="contact" className="scroll-mt-24">
      <PortalCard
        icon={AddressBook}
        title="Addresses and emergency contact"
        description="You can keep these up to date yourself."
        action={<EditDetailsButton label="Edit addresses and contact" onClick={onEdit} />}
      >
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Home" value={c.residential_address} />
          <ProfileFact label="Work" value={c.work_address} />
          <ProfileFact label="Emergency contact" value={c.next_of_kin_name} />
          <ProfileFact label="Their phone" value={displayPhone(c.next_of_kin_phone)} />
          <ProfileFact label="KRA PIN" value={c.tax_pin} />
        </dl>
      </PortalCard>
    </div>
  );
}
