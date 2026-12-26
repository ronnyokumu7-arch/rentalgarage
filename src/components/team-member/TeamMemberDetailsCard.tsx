// src/components/team-member/TeamMemberDetailsCard.tsx
// A team member's details; the pen opens one edit window (incl. promoting or moving them).
import { IdentificationCard } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import EditDetailsButton from "@/components/my-profile/EditDetailsButton";
import ProfileFact from "@/components/my-profile/ProfileFact";
import { roleLabel } from "@/lib/profile/roles";
import { ADMIN_DEPARTMENT } from "@/lib/team/jobTitles";
import type { User } from "@/lib/types";
import { memberEmail, NO_EMAIL_YET } from "@/lib/team/memberEmail";
import { displayPhone } from "@/lib/phone";

interface Props {
  user: User;
  agencyName?: string;
  /** Hidden when this viewer can't edit them (e.g. an admin viewing the owner). */
  onEdit?: () => void;
}

export default function TeamMemberDetailsCard({ user, agencyName, onEdit }: Props) {
  const department = user.department && user.department !== ADMIN_DEPARTMENT ? user.department : null;
  return (
    <div id="details" className="scroll-mt-24">
      <PortalCard
        icon={IdentificationCard}
        title="Details"
        description="Contact details, and where they sit in the team."
        action={onEdit ? <EditDetailsButton label="Edit details and job" onClick={onEdit} /> : undefined}
      >
        <dl className="-my-3 divide-y divide-surface-border">
          <ProfileFact label="Name" value={user.full_name} />
          <ProfileFact label="Email" value={memberEmail(user.email) ?? (user.email ? NO_EMAIL_YET : null)} />
          <ProfileFact label="Phone" value={displayPhone(user.phone_number)} />
          <ProfileFact label="Role" value={roleLabel(user)} />
          {user.role === "tenant_staff" && <ProfileFact label="Department" value={department} />}
          <ProfileFact label="Job title" value={user.job_title} />
          {agencyName && <ProfileFact label="Agency" value={agencyName} />}
          {user.created_at && (
            <ProfileFact label="Member since" value={format(new Date(user.created_at), "d MMM yyyy")} />
          )}
        </dl>
        <p className="mt-5 text-xs text-ink-subtle">
          Tasks go to people by job title, so changing it also changes which tasks reach them.
        </p>
      </PortalCard>
    </div>
  );
}
