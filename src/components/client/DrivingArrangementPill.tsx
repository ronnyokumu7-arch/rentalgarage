// src/components/client/DrivingArrangementPill.tsx
"use client";

import { Car, User, Briefcase } from "@phosphor-icons/react/ssr";
import StatusBadge from "@/components/ui/StatusBadge";
import { WAITING, type StatusInfo } from "@/lib/status";

type Arrangement = "self_drive" | "own_driver" | "chauffeur" | "pending" | string;

export const DRIVING_ARRANGEMENT: Record<"self_drive" | "own_driver" | "chauffeur", StatusInfo> = {
  self_drive: { label: "Self drive", tone: "neutral", icon: Car },
  own_driver: { label: "Own driver", tone: "brand", icon: User },
  chauffeur: { label: "Chauffeur", tone: "info", icon: Briefcase },
};

/** How the client drives: self drive, their own driver, or one of ours. */
export default function DrivingArrangementPill({ arrangement }: { arrangement?: Arrangement | null }) {
  // Pending or missing → "Waiting…" placeholder (italic, muted — same treatment as "Not provided")
  if (!arrangement || arrangement === "pending") {
    return <StatusBadge {...WAITING} look="label" hint="Driving arrangement not chosen yet" />;
  }

  const info =
    DRIVING_ARRANGEMENT[arrangement as keyof typeof DRIVING_ARRANGEMENT] ??
    ({
      label: arrangement.replace(/_/g, " ").replace(/^\w/, (l) => l.toUpperCase()),
      tone: "neutral",
      icon: Car,
    } as StatusInfo);

  return <StatusBadge {...info} look="label" />;
}
