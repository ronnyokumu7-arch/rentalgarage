// src/components/partner/settings/ProfileCard.tsx
// The partner's own details. One pen button opens a single edit window.
"use client";

import { useState } from "react";
import { IdentificationCard } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import EmailModal from "@/components/partner/settings/EmailModal";
import PartnerDetailsModal from "@/components/partner/settings/PartnerDetailsModal";
import { formatDateTime } from "@/lib/partner/format";
import type { Partner } from "@/lib/partner/types";
import { displayPhone } from "@/lib/phone";

export default function ProfileCard({ partner, agencyName }: { partner: Partner; agencyName?: string }) {
  const [editing, setEditing] = useState<"details" | "email" | null>(null);
  const close = () => setEditing(null);

  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={IdentificationCard}
        title="Your details"
        description="How you sign in and how your agency reaches you."
        action={<EditDetailsButton onClick={() => setEditing("details")} />}
      >
        <dl className="-my-3 divide-y divide-surface-border">
          <ProfileFact label="Name" value={partner.full_name} />
          <ProfileFact label="Email" value={partner.email} />
          <ProfileFact label="Phone" value={displayPhone(partner.phone_number)} />
          <ProfileFact
            label="Last sign-in"
            value={partner.last_login_at ? formatDateTime(partner.last_login_at) : "—"}
          />
        </dl>
        <p className="mt-5 text-xs text-ink-subtle">
          Your name is on your contract, so {agencyName ?? "your agency"} changes it for you.
        </p>
      </PortalCard>
      {editing === "details" && (
        <PartnerDetailsModal
          email={partner.email}
          agencyName={agencyName}
          onClose={close}
          onChangeEmail={() => setEditing("email")}
        />
      )}
      {editing === "email" && <EmailModal currentEmail={partner.email} onClose={close} />}
    </div>
  );
}
