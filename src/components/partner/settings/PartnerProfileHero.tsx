// src/components/partner/settings/PartnerProfileHero.tsx
// The partner's profile header: name, agency, and account protection.
"use client";

import { CalendarCheck, CheckCircle, Clock, WarningCircle } from "@phosphor-icons/react";
import { formatDistanceToNow, format } from "date-fns";
import Avatar from "@/components/ui/Avatar";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import type { AccountProtection } from "@/hooks/my-profile/useAccountProtection";
import type { Partner } from "@/lib/partner/types";

interface Props {
  partner: Partner;
  agencyName?: string;
  protection: AccountProtection;
}

export default function PartnerProfileHero({ partner, agencyName, protection }: Props) {
  const facts: HeroFact[] = [
    partner.email_verified
      ? { icon: CheckCircle, label: "Email confirmed", tone: "success" }
      : { icon: WarningCircle, label: "Email not confirmed", tone: "warning" },
  ];
  if (partner.created_at)
    facts.push({ icon: CalendarCheck, label: `Partner since ${format(new Date(partner.created_at), "MMM yyyy")}` });
  if (partner.last_login_at)
    facts.push({
      icon: Clock,
      label: `Signed in ${formatDistanceToNow(new Date(partner.last_login_at), { addSuffix: true })}`,
    });

  return (
    <ProfileHero
      name={partner.full_name}
      person
      photo={<Avatar name={partner.full_name} src={partner.avatar_url} size="2xl" />}
      eyebrow={agencyName ? `Partner of ${agencyName}` : "Partner account"}
      subtitle={partner.email}
      facts={facts}
      protection={protection}
    />
  );
}
