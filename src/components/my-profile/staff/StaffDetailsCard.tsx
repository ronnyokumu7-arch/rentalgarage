// src/components/my-profile/staff/StaffDetailsCard.tsx
// A staff member's own details. One pen button opens a single edit window.
"use client";

import { useState } from "react";
import { IdentificationCard } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import EmailChangeModal from "@/components/my-profile/staff/EmailChangeModal";
import StaffDetailsModal from "@/components/my-profile/staff/StaffDetailsModal";
import { roleLabel } from "@/lib/profile/roles";
import type { User } from "@/lib/types";
import { displayPhone } from "@/lib/phone";

export default function StaffDetailsCard({ user, agencyName }: { user: User; agencyName?: string }) {
  const [editing, setEditing] = useState<"details" | "email" | null>(null);
  const close = () => setEditing(null);

  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={IdentificationCard}
        title="Your details"
        description="How you sign in and how your team sees you."
        action={<EditDetailsButton onClick={() => setEditing("details")} />}
      >
        <dl className="-my-3 divide-y divide-surface-border">
          <ProfileFact label="Name" value={user.full_name} />
          <ProfileFact label="Email" value={user.email} />
          <ProfileFact label="Phone" value={displayPhone(user.phone_number)} />
          <ProfileFact label="Job title" value={user.job_title} />
          {user.department && <ProfileFact label="Department" value={user.department} />}
          <ProfileFact label="Role" value={roleLabel(user)} />
          {agencyName && <ProfileFact label="Agency" value={agencyName} />}
          {user.created_at && (
            <ProfileFact label="Member since" value={format(new Date(user.created_at), "d MMM yyyy")} />
          )}
        </dl>
        <p className="mt-5 text-xs text-ink-subtle">
          {user.role === "super_admin"
            ? "Your role is managed by the platform."
            : "Your role, job title and permissions are set by your agency's owner or admins."}
        </p>
      </PortalCard>
      {editing === "details" && (
        <StaffDetailsModal user={user} onClose={close} onChangeEmail={() => setEditing("email")} />
      )}
      {editing === "email" && <EmailChangeModal currentEmail={user.email} onClose={close} />}
    </div>
  );
}
