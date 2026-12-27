// src/components/tenants/AgencyProfileHero.tsx
// The top of an agency's page for the platform team: who the agency is, its
// plan and status, and how healthy it is. Same header as every other profile.
"use client";

import { CalendarCheck, CreditCard, Envelope, type Icon } from "@phosphor-icons/react";
import { format } from "date-fns";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import ContactButtons from "@/components/my-profile/ContactButtons";
import ProfileMenu, { type ProfileMenuItem } from "@/components/my-profile/ProfileMenu";
import Avatar from "@/components/ui/Avatar";
import { phoneDigits } from "@/lib/client-profile/format";
import type { StatusTone } from "@/lib/status";
import { agencyStatus, planLabel } from "@/lib/tenants/status";
import type { HealthScore, Tenant } from "@/lib/types";

const PILL_TONE: Record<StatusTone, HeroFact["tone"]> = {
  success: "success",
  brand: "neutral",
  warning: "warning",
  danger: "warning",
  info: "neutral",
  neutral: "neutral",
};
const HEALTH_LEVEL = { low: "strong", medium: "good", high: "attention", critical: "attention" } as const;
const HEALTH_WORDS = { strong: "Healthy", good: "Steady", attention: "At risk" } as const;

function day(value: string) {
  return format(new Date(value), "d MMM yyyy");
}

function facts(tenant: Tenant): HeroFact[] {
  const status = agencyStatus(tenant);
  let label = status.label;
  if (status.label === "Trial" && tenant.trial_ends_at) label = `Trial until ${day(tenant.trial_ends_at)}`;
  const list: HeroFact[] = [
    { icon: (status.icon ?? CalendarCheck) as Icon, label, tone: PILL_TONE[status.tone], hint: status.hint },
    { icon: CreditCard, label: `${planLabel(tenant.plan)} plan` },
  ];
  if (tenant.created_at)
    list.push({
      icon: CalendarCheck,
      label: `Joined ${format(new Date(tenant.created_at), "MMM yyyy")}`,
      besideSubtitle: true,
    });
  return list;
}

export default function AgencyProfileHero({
  tenant,
  health,
  healthLoading,
  onChangeEmail,
}: {
  tenant: Tenant;
  health: HealthScore | null;
  healthLoading: boolean;
  onChangeEmail: () => void;
}) {
  const logo = tenant.profile?.logo_url;
  const adminName = tenant.admin_name || tenant.name;
  const digits = phoneDigits(tenant.admin_phone || tenant.phone_number || "");
  const items: ProfileMenuItem[] = [{ label: "Change admin email", icon: Envelope, onClick: onChangeEmail }];

  // The ring is the agency's health score out of 100 (Health tab), once it has loaded.
  const level = health ? HEALTH_LEVEL[health.riskLevel] : "good";
  const protection =
    health || healthLoading
      ? { items: [], score: health?.score ?? 0, total: 100, level, ready: Boolean(health) }
      : undefined;

  return (
    <ProfileHero
      name={tenant.name}
      eyebrow="Agency"
      subtitle={`Agency ID ${tenant.id} · ${tenant.email}`}
      facts={facts(tenant)}
      protection={protection}
      protectionLabel="Agency health"
      levelText={HEALTH_WORDS}
      ringText={health ? String(health.score) : "–"}
      ringHref="#health"
      phoneLayout="banner"
      phoneMenu={<ProfileMenu label="Agency actions" items={items} />}
      photo={
        logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- agency logos live on their own hosts
          <img src={logo} alt="" className="h-28 w-28 rounded-full bg-white object-contain p-3" />
        ) : (
          <Avatar name={tenant.name} size="2xl" />
        )
      }
      actions={
        <div className="flex items-center gap-2">
          {digits && <ContactButtons digits={digits} name={adminName} />}
          <div className="hidden sm:block">
            <ProfileMenu label="Agency actions" items={items} />
          </div>
        </div>
      }
    />
  );
}
