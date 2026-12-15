// src/components/client/DrivingArrangementPill.tsx
"use client";

import { Car, User, Briefcase } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

type Arrangement = "self_drive" | "own_driver" | "chauffeur" | "pending" | string;

const arrangementConfig: Record<string, { icon: Icon; label: string; textClass: string }> = {
  self_drive: {
    icon: Car,
    label: "Self Drive",
    textClass: "text-blue-600 dark:text-blue-400",
  },
  own_driver: {
    icon: User,
    label: "Own Driver",
    textClass: "text-purple-600 dark:text-purple-400",
  },
  chauffeur: {
    icon: Briefcase,
    label: "Chauffeur",
    textClass: "text-emerald-600 dark:text-emerald-400",
  },
};

export default function DrivingArrangementPill({
  arrangement,
}: {
  arrangement?: Arrangement | null;
}) {
  // ✅ Pending or missing → "Waiting…" placeholder (italic, muted — same treatment as "Not provided")
  if (!arrangement || arrangement === "pending") {
    return (
      <span className="italic text-[13px] text-[var(--color-ink-subtle)]">Waiting…</span>
    );
  }

  const config = arrangementConfig[arrangement] || {
    icon: Car,
    label: arrangement.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
    textClass: "text-[var(--color-ink-muted)]",
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${config.textClass}`}>
      <config.icon size={12} weight="bold" aria-hidden="true" />
      {config.label}
    </span>
  );
}
