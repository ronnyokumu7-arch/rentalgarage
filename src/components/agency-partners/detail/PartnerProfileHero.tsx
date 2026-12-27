// src/components/agency-partners/detail/PartnerProfileHero.tsx
// The top of a partner's page: who they are, where the partnership stands,
// how ready it is, and the account actions.
"use client";

import {
  ArrowCounterClockwise,
  CalendarCheck,
  Car,
  CheckCircle,
  Clock,
  Envelope,
  FileText,
  LinkSimple,
  PencilSimple,
  Prohibit,
  WarningCircle,
} from "@phosphor-icons/react";
import { format } from "date-fns";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import ContactButtons from "@/components/my-profile/ContactButtons";
import ProfileMenu, { type ProfileMenuItem } from "@/components/my-profile/ProfileMenu";
import Avatar from "@/components/ui/Avatar";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import type { PartnerDetail } from "@/lib/agency-partners/types";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { phoneDigits } from "@/lib/client-profile/format";
import { isOpenContract, signedContract } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

const READY_WORDS = { strong: "Ready", good: "Almost ready", attention: "Needs setting up" } as const;

function facts({ partner, agreement, vehicles }: PartnerDetail, contracts: PartnerContract[]): HeroFact[] {
  const list: HeroFact[] = [];
  if (partner.is_suspended) list.push({ icon: Prohibit, label: "Suspended", tone: "warning" });
  else if (partner.account_status === "active")
    list.push({ icon: CheckCircle, label: "Portal active", tone: "success" });
  else if (partner.account_status === "invited") list.push({ icon: Clock, label: "Invite sent", tone: "warning" });
  else list.push({ icon: WarningCircle, label: "No portal access", tone: "warning" });

  if (signedContract(contracts)) list.push({ icon: FileText, label: "Contract signed", tone: "success" });
  else if (contracts.some(isOpenContract))
    list.push({ icon: FileText, label: "Contract out for signing", tone: "warning" });

  if (agreement?.status === "active")
    list.push({
      icon: CalendarCheck,
      label: `Partner since ${format(new Date(agreement.starts_on), "MMM yyyy")}`,
      besideSubtitle: true,
    });
  list.push({ icon: Car, label: `${vehicles.length} car${vehicles.length === 1 ? "" : "s"}` });
  return list;
}

export default function PartnerProfileHero({
  detail,
  contracts,
  readiness,
  dialogs,
}: {
  detail: PartnerDetail;
  contracts: PartnerContract[];
  readiness: ClientReadiness;
  dialogs: PartnerDialogs;
}) {
  const { partner } = detail;
  const digits = phoneDigits(partner.phone_number);
  const invited = partner.account_status === "invited";
  const items: ProfileMenuItem[] = [
    { label: "Edit details", icon: PencilSimple, onClick: () => dialogs.open({ kind: "edit" }) },
    { label: "Change email", icon: Envelope, onClick: () => dialogs.open({ kind: "email" }) },
    ...(partner.is_suspended
      ? []
      : [
          {
            label: invited ? "Re-send invite" : "Send sign-in link",
            icon: LinkSimple,
            onClick: () => dialogs.open({ kind: "access" }),
          },
        ]),
    partner.is_suspended
      ? { label: "Reactivate", icon: ArrowCounterClockwise, onClick: () => dialogs.open({ kind: "reactivate" }) }
      : { label: "Suspend", icon: Prohibit, danger: true, onClick: () => dialogs.open({ kind: "suspend" }) },
  ];

  return (
    <ProfileHero
      name={partner.full_name}
      person
      eyebrow="Partner"
      subtitle={partner.email}
      facts={facts(detail, contracts)}
      protection={readiness}
      protectionLabel="Partnership"
      levelText={READY_WORDS}
      ringHref="#ready"
      // Phones: the score sits in the banner and the ⋮ menu beside the name.
      phoneLayout="banner"
      phoneMenu={<ProfileMenu label="Partner actions" items={items} />}
      photo={<Avatar name={partner.full_name} size="2xl" />}
      actions={
        <div id="partner-actions" className="flex scroll-mt-24 items-center gap-2">
          {digits && <ContactButtons digits={digits} name={partner.full_name} />}
          <div className="hidden sm:block">
            <ProfileMenu label="Partner actions" items={items} />
          </div>
        </div>
      }
    />
  );
}
