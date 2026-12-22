// src/components/my-profile/staff/StaffDetailsCard.tsx
// A staff member's own details: what they can change, and what the agency sets.
"use client";

import { Briefcase, IdentificationCard, Phone, User as UserIcon } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import EditableFact from "@/components/my-profile/EditableFact";
import ProfileFact from "@/components/my-profile/ProfileFact";
import EmailChangeModal from "@/components/my-profile/staff/EmailChangeModal";
import FactModal from "@/components/my-profile/staff/FactModal";
import { roleLabel } from "@/lib/profile/roles";
import type { User } from "@/lib/types";

export default function StaffDetailsCard({ user, agencyName }: { user: User; agencyName?: string }) {
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard icon={IdentificationCard} title="Your details" description="How you sign in and how your team sees you.">
        <dl className="-my-3 divide-y divide-surface-border">
          <EditableFact
            label="Name"
            value={user.full_name}
            dialog={(close) => (
              <FactModal
                field="full_name"
                label="Full name"
                title="Your name"
                subtitle="Shown to your team and on the records you create."
                initial={user.full_name}
                icon={UserIcon}
                autoComplete="name"
                required
                onClose={close}
              />
            )}
          />
          <EditableFact
            label="Email"
            value={user.email}
            dialog={(close) => <EmailChangeModal currentEmail={user.email} onClose={close} />}
          />
          <EditableFact
            label="Phone"
            value={user.phone_number ?? null}
            dialog={(close) => (
              <FactModal
                field="phone_number"
                label="Phone"
                title="Your phone number"
                subtitle="So your team can reach you."
                initial={user.phone_number}
                icon={Phone}
                inputMode="tel"
                autoComplete="tel"
                placeholder="+254 712 345 678"
                hint="Leave it empty to remove your number."
                onClose={close}
              />
            )}
          />
          <EditableFact
            label="Job title"
            value={user.job_title ?? null}
            dialog={(close) => (
              <FactModal
                field="job_title"
                label="Job title"
                title="Your job title"
                subtitle="Shown under your name, e.g. Fleet manager."
                initial={user.job_title}
                icon={Briefcase}
                placeholder="Fleet manager"
                onClose={close}
              />
            )}
          />
          <ProfileFact label="Role" value={roleLabel(user)} />
          {agencyName && <ProfileFact label="Agency" value={agencyName} />}
          {user.created_at && <ProfileFact label="Member since" value={format(new Date(user.created_at), "d MMM yyyy")} />}
        </dl>
        <p className="mt-5 text-xs text-ink-subtle">
          {user.role === "super_admin"
            ? "Your role is managed by the platform."
            : "Your role and permissions are set by your agency's owner or admins."}
        </p>
      </PortalCard>
    </div>
  );
}
