// src/components/client-profile/ClientProfileHero.tsx
// The top of a client's page: who they are, their standing, and how ready they are to rent.
"use client";

import type { ReactNode } from "react";
import { CalendarCheck, CheckCircle, Clock, Flag, Prohibit, ShieldWarning, WarningCircle } from "@phosphor-icons/react";
import { format, formatDistanceToNow } from "date-fns";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import Avatar from "@/components/ui/Avatar";
import SecureImage from "@/components/ui/SecureImage";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { clientStatusInfo, expiredLicence } from "@/lib/clients/shownStatus";
import type { Client } from "@/lib/types";

const ARRANGEMENT: Record<string, string> = {
  self_drive: "Self drive",
  own_driver: "Brings their own driver",
  chauffeur: "Chauffeur driven",
  pending: "Driving not chosen yet",
};
const READY_WORDS = { strong: "Ready", good: "Almost ready", attention: "Not ready yet" } as const;

function facts(c: Client): HeroFact[] {
  const list: HeroFact[] = [];
  if (c.status === "suspended") list.push({ icon: Prohibit, label: "Suspended", tone: "warning" });
  else if (c.status === "active" && expiredLicence(c))
    list.push({ icon: Clock, label: "Inactive", tone: "warning", hint: clientStatusInfo(c).hint });
  else if (c.status === "active") list.push({ icon: CheckCircle, label: "Active", tone: "success" });
  else list.push({ icon: Clock, label: c.status === "inactive" ? "Inactive" : "Pending", tone: "warning" });

  if (c.verification_status === "verified") list.push({ icon: CheckCircle, label: "Verified", tone: "success" });
  else if (c.verification_status === "under_review")
    list.push({ icon: ShieldWarning, label: "Waiting for review", tone: "warning" });
  else if (c.verification_status === "rejected")
    list.push({ icon: WarningCircle, label: "Verification rejected", tone: "warning" });
  else list.push({ icon: WarningCircle, label: "Not verified", tone: "warning" });

  if (c.is_flagged) list.push({ icon: Flag, label: "Flagged", tone: "warning" });
  list.push({
    icon: CalendarCheck,
    label: `Client since ${format(new Date(c.created_at), "MMM yyyy")}`,
    besideSubtitle: true,
  });
  if (c.last_login_at)
    list.push({
      icon: Clock,
      label: `On the portal ${formatDistanceToNow(new Date(c.last_login_at), { addSuffix: true })}`,
    });
  return list;
}

export default function ClientProfileHero({
  client,
  readiness,
  actions,
  phoneMenu,
}: {
  client: Client;
  readiness: ClientReadiness;
  actions: ReactNode;
  /** The ⋮ menu, shown beside the name on phones. */
  phoneMenu?: ReactNode;
}) {
  const name = [client.first_name, client.last_name].filter(Boolean).join(" ") || client.full_name;
  const initials = <Avatar name={name} size="2xl" />;
  return (
    <ProfileHero
      name={name}
      person
      eyebrow="Client"
      subtitle={ARRANGEMENT[client.driving_arrangement] ?? undefined}
      facts={facts(client)}
      protection={readiness}
      protectionLabel="Ready to rent"
      levelText={READY_WORDS}
      ringHref="#ready"
      actions={actions}
      // Phones: the score sits in the banner and the ⋮ menu beside the name.
      phoneLayout="banner"
      phoneMenu={phoneMenu}
      photo={
        client.avatar_image ? (
          <SecureImage
            src={client.avatar_image}
            alt={name}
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
