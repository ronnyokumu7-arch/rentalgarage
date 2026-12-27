// src/components/client-portal/profile/OwnProfileHero.tsx
// The top of a client's own profile: who they are, who they rent with, and how ready they are.
"use client";

import { CalendarCheck, CheckCircle, Clock, Prohibit, ShieldWarning, WarningCircle } from "@phosphor-icons/react";
import { format } from "date-fns";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import Avatar from "@/components/ui/Avatar";
import SecureImage from "@/components/ui/SecureImage";
import { clientsApi, type PortalClient } from "@/lib/api/clients";
import type { ClientReadiness } from "@/lib/client-profile/readiness";

const READY_WORDS = { strong: "Ready", good: "Almost ready", attention: "Not ready yet" } as const;

function facts(c: PortalClient): HeroFact[] {
  const list: HeroFact[] = [];
  if (c.status === "suspended") list.push({ icon: Prohibit, label: "On hold", tone: "warning" });

  if (c.verification_status === "verified") list.push({ icon: CheckCircle, label: "ID checked", tone: "success" });
  else if (c.verification_status === "under_review")
    list.push({ icon: ShieldWarning, label: "Documents being checked", tone: "warning" });
  else list.push({ icon: WarningCircle, label: "ID not checked yet", tone: "warning" });

  if (c.created_at)
    list.push({ icon: CalendarCheck, label: `Client since ${format(new Date(c.created_at), "MMM yyyy")}` });
  if (c.last_login_at)
    list.push({ icon: Clock, label: `Last signed in ${format(new Date(c.last_login_at), "d MMM, HH:mm")}` });
  return list;
}

export default function OwnProfileHero({
  client,
  agency,
  readiness,
}: {
  client: PortalClient;
  agency: string;
  readiness: ClientReadiness;
}) {
  const name = [client.first_name, client.last_name].filter(Boolean).join(" ") || client.full_name || "Your account";
  const initials = <Avatar name={name} size="2xl" />;
  return (
    <ProfileHero
      name={name}
      person
      eyebrow="Your profile"
      subtitle={`Renting with ${agency}`}
      facts={facts(client)}
      protection={readiness}
      protectionLabel="Ready to rent"
      levelText={READY_WORDS}
      ringHref="#ready"
      photo={
        client.avatar_image ? (
          <SecureImage
            src={client.avatar_image}
            sign={clientsApi.getMyPhotoLink}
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
