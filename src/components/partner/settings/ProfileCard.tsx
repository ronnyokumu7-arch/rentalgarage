// src/components/partner/settings/ProfileCard.tsx
// The partner's own details: what they can change, and what they can check.
"use client";

import { IdentificationCard } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import EditableFact from "@/components/my-profile/EditableFact";
import ProfileFact from "@/components/my-profile/ProfileFact";
import EmailModal from "@/components/partner/settings/EmailModal";
import PhoneModal from "@/components/partner/settings/PhoneModal";
import { formatDateTime } from "@/lib/partner/format";
import type { Partner } from "@/lib/partner/types";

export default function ProfileCard({ partner, agencyName }: { partner: Partner; agencyName?: string }) {
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard icon={IdentificationCard} title="Your details" description="How you sign in and how your agency reaches you.">
        <dl className="-my-3 divide-y divide-surface-border">
          <ProfileFact label="Name" value={partner.full_name} />
          <EditableFact
            label="Email"
            value={partner.email}
            dialog={(close) => <EmailModal currentEmail={partner.email} onClose={close} />}
          />
          <EditableFact
            label="Phone"
            value={partner.phone_number ?? null}
            dialog={(close) => <PhoneModal agencyName={agencyName} onClose={close} />}
          />
          <ProfileFact label="Last sign-in" value={partner.last_login_at ? formatDateTime(partner.last_login_at) : "—"} />
        </dl>
        <p className="mt-5 text-xs text-ink-subtle">
          Your name is on your contract, so {agencyName ?? "your agency"} changes it for you.
        </p>
      </PortalCard>
    </div>
  );
}
