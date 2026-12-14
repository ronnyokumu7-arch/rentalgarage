// src/components/client/DrivingArrangementPill.tsx
"use client";

import { Car, User, Briefcase } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import StatusPill from "@/components/ui/StatusPill";

type Arrangement = "self_drive" | "own_driver" | "chauffeur" | string;

const arrangementConfig: Record<string, { icon: Icon; label: string; className: string }> = {
  self_drive: {
    icon: Car,
    label: "Self Drive",
    className: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  own_driver: {
    icon: User,
    label: "Own Driver",
    className: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
  chauffeur: {
    icon: Briefcase,
    label: "Chauffeur",
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

export default function DrivingArrangementPill({ arrangement }: { arrangement: Arrangement }) {
  const config = arrangementConfig[arrangement] || {
    icon: Car,
    label: arrangement.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
    className: "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]",
  };

  return (
    <StatusPill
      label={config.label}
      icon={config.icon}
      className={config.className}
    />
  );
}
