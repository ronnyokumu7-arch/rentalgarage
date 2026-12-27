// src/components/team-member/TeamMemberHero.tsx
// A team member's profile header, as an admin sees it.
"use client";

import type { ReactNode } from "react";
import { CalendarCheck, CheckCircle, Clock, Prohibit, WarningCircle } from "@phosphor-icons/react";
import { format, formatDistanceToNow } from "date-fns";
import Avatar from "@/components/ui/Avatar";
import SecureImage from "@/components/ui/SecureImage";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import type { AccountProtection } from "@/hooks/my-profile/useAccountProtection";
import { roleLabel } from "@/lib/profile/roles";
import { ADMIN_DEPARTMENT } from "@/lib/team/jobTitles";
import type { User } from "@/lib/types";

interface Props {
  user: User;
  agencyName?: string;
  protection?: AccountProtection;
  actions: ReactNode;
}

export default function TeamMemberHero({ user, agencyName, protection, actions }: Props) {
  const facts: HeroFact[] = [
    user.is_suspended
      ? { icon: Prohibit, label: "Suspended", tone: "warning" }
      : { icon: CheckCircle, label: "Active", tone: "success" },
    user.email_verified
      ? { icon: CheckCircle, label: "Email confirmed", tone: "success" }
      : { icon: WarningCircle, label: "Email not confirmed", tone: "warning" },
  ];
  if (user.created_at)
    facts.push({ icon: CalendarCheck, label: `Member since ${format(new Date(user.created_at), "MMM yyyy")}` });
  facts.push({
    icon: Clock,
    label: user.last_login_at
      ? `Signed in ${formatDistanceToNow(new Date(user.last_login_at), { addSuffix: true })}`
      : "Hasn't signed in yet",
  });

  const department = user.department && user.department !== ADMIN_DEPARTMENT ? user.department : null;
  const subtitle = [user.job_title, department, agencyName].filter(Boolean).join(" · ");
  const initials = <Avatar name={user.full_name} size="2xl" />;

  return (
    <ProfileHero
      name={user.full_name}
      person
      eyebrow={roleLabel(user)}
      subtitle={subtitle || undefined}
      facts={facts}
      protection={protection}
      actions={actions}
      photo={
        user.avatar_url ? (
          <SecureImage
            src={user.avatar_url}
            alt={user.full_name}
            className="h-24 w-24 rounded-full object-cover sm:h-28 sm:w-28"
            fallback={initials}
          />
        ) : (
          initials
        )
      }
    />
  );
}
