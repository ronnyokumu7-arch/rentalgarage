// src/components/companies/CompanyHero.tsx
// The top of a company's page: who it is, its standing, and how close it is to being bookable.
"use client";

import type { ReactNode } from "react";
import { Buildings, CalendarCheck, CheckCircle, Clock, Prohibit, UsersThree } from "@phosphor-icons/react";
import { format } from "date-fns";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import type { Company } from "@/lib/api/companies";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { COMPANY_STATUS } from "@/lib/companies/status";

const READY_WORDS = { strong: "Ready", good: "Almost ready", attention: "Not ready yet" } as const;

function facts(c: Company): HeroFact[] {
  const standing: HeroFact = c.is_archived
    ? { icon: Clock, label: "Archived", tone: "neutral" }
    : c.status === "approved"
      ? { icon: CheckCircle, label: "Approved", tone: "success" }
      : { icon: c.status === "pending" ? Clock : Prohibit, label: COMPANY_STATUS[c.status].label, tone: "warning" };
  return [
    standing,
    { icon: UsersThree, label: `${c.staff_count} staff` },
    { icon: CalendarCheck, label: `Added ${format(new Date(c.created_at), "MMM yyyy")}`, besideSubtitle: true },
  ];
}

interface Props {
  company: Company;
  readiness: ClientReadiness;
  actions: ReactNode;
  phoneMenu: ReactNode;
}

export default function CompanyHero({ company, readiness, actions, phoneMenu }: Props) {
  return (
    <ProfileHero
      name={company.name}
      eyebrow="Company"
      subtitle={[company.type_label, company.trading_name].filter(Boolean).join(" · ") || "Type not added"}
      facts={facts(company)}
      protection={readiness}
      protectionLabel="Ready to book"
      levelText={READY_WORDS}
      ringHref="#ready"
      actions={actions}
      phoneLayout="banner"
      phoneMenu={phoneMenu}
      photo={
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-subtle text-primary sm:h-28 sm:w-28">
          <Buildings size={44} weight="duotone" aria-hidden="true" />
        </div>
      }
    />
  );
}
