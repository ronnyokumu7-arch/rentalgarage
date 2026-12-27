// src/components/driver-profile/DriverProfileHero.tsx
// The top of a driver's page: who they are, their status, and how ready they are to drive.
"use client";

import type { ReactNode } from "react";
import {
  Archive,
  CalendarCheck,
  Car,
  CheckCircle,
  Clock,
  Prohibit,
  ShieldWarning,
  UserCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import { format } from "date-fns";
import ProfileHero, { type HeroFact } from "@/components/my-profile/ProfileHero";
import Avatar from "@/components/ui/Avatar";
import SecureImage from "@/components/ui/SecureImage";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { EMPLOYMENT_LABEL } from "@/lib/driver-profile/labels";
import type { Driver } from "@/lib/types";

const READY_WORDS = { strong: "Ready", good: "Almost ready", attention: "Not ready yet" } as const;

function facts(d: Driver): HeroFact[] {
  const list: HeroFact[] = [];
  if (d.is_archived) list.push({ icon: Archive, label: "Archived", tone: "warning" });
  else if (d.status === "available") list.push({ icon: CheckCircle, label: "Available", tone: "success" });
  else if (d.status === "on_trip") list.push({ icon: Car, label: "On a trip", tone: "success" });
  else if (d.status === "on_leave") list.push({ icon: Clock, label: "On leave" });
  else list.push({ icon: Prohibit, label: "Suspended", tone: "warning" });

  if (d.verification_status === "verified") list.push({ icon: CheckCircle, label: "Verified", tone: "success" });
  else if (d.verification_status === "under_review")
    list.push({ icon: ShieldWarning, label: "Waiting for review", tone: "warning" });
  else if (d.verification_status === "rejected")
    list.push({ icon: WarningCircle, label: "Verification rejected", tone: "warning" });
  else list.push({ icon: WarningCircle, label: "Not verified", tone: "warning" });

  if (d.user_id) list.push({ icon: UserCircle, label: "Has a team account" });
  list.push({
    icon: CalendarCheck,
    label: `Driver since ${format(new Date(d.created_at), "MMM yyyy")}`,
    besideSubtitle: true,
  });
  return list;
}

export default function DriverProfileHero({
  driver,
  readiness,
  actions,
  phoneMenu,
}: {
  driver: Driver;
  readiness: ClientReadiness;
  actions: ReactNode;
  /** The ⋮ menu, shown beside the name on phones. */
  phoneMenu?: ReactNode;
}) {
  const initials = <Avatar name={driver.full_name} size="2xl" />;
  return (
    <ProfileHero
      name={driver.full_name}
      person
      eyebrow="Driver"
      subtitle={EMPLOYMENT_LABEL[driver.employment_type]}
      facts={facts(driver)}
      protection={readiness}
      protectionLabel="Ready to drive"
      levelText={READY_WORDS}
      ringHref="#ready"
      actions={actions}
      // Phones: the score sits in the banner and the ⋮ menu beside the name.
      phoneLayout="banner"
      phoneMenu={phoneMenu}
      photo={
        driver.profile_photo_key ? (
          <SecureImage
            src={driver.profile_photo_key}
            alt={driver.full_name}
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
