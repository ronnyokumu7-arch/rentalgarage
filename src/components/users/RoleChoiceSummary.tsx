// src/components/users/RoleChoiceSummary.tsx
// Shown at the top of the Add-manually and Invite windows when the role was already
// chosen in the Add Member menu, so the window does not ask the same question again.
// "Change" brings back the full Admin / Operational staff choice.
"use client";

import { Shield, Briefcase } from "@phosphor-icons/react/ssr";

export type TeamRoleChoice = "admin" | "staff";

const ROLE_COPY: Record<TeamRoleChoice, { label: string; detail: string; icon: typeof Shield }> = {
  admin: { label: "Admin", detail: "Leadership & management", icon: Shield },
  staff: { label: "Operational staff", detail: "Day-to-day operations", icon: Briefcase },
};

export default function RoleChoiceSummary({
  role,
  onChange,
  className = "",
}: {
  role: TeamRoleChoice;
  onChange: () => void;
  className?: string;
}) {
  const { label, detail, icon: RoleIcon } = ROLE_COPY[role];
  return (
    <div
      className={`flex items-center gap-3 rounded-ui border border-primary/30 bg-primary-subtle px-3 py-2.5 ${className}`}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-primary">
        <RoleIcon size={16} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink-primary">{label}</span>
        <span className="block truncate text-xs text-ink-muted">{detail}</span>
      </span>
      <button
        type="button"
        onClick={onChange}
        className="shrink-0 cursor-pointer rounded-ui px-2 py-1 text-xs font-semibold text-primary-text transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        Change
      </button>
    </div>
  );
}
