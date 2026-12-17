// src/components/users/UserStatusPill.tsx
"use client";

import {
  CheckCircle,
  Clock,
  Star,
  Shield,
  Envelope as Mail,
  ShieldWarning as ShieldAlert,
  Prohibit as Ban,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { User } from "@/lib/types";

type PillState = {
  label: string;
  Icon: Icon;
  color: string;
  tooltip: string;
};

function getLifecycle(user: User): PillState {
  const emailVerified = user.email_verified === true;
  const phoneVerified = user.phone_verified === true;
  const bothVerified = emailVerified && phoneVerified;
  const partiallyVerified = emailVerified || phoneVerified;

  // ✅ Agency Owner — rich gold
  if (user.is_tenant_owner === true) {
    return {
      label: "Agency Owner",
      Icon: Star,
      color: "text-amber-500 dark:text-amber-400",
      tooltip: "Primary owner of this tenant",
    };
  }
  if (user.is_suspended === true) {
    return {
      label: "Suspended",
      Icon: ShieldAlert,
      color: "text-rose-600 dark:text-rose-400",
      tooltip: "Account suspended by admin",
    };
  }
  if (user.is_active === false) {
    return {
      label: "Inactive",
      Icon: Ban,
      color: "text-[var(--color-ink-muted)]",
      tooltip: "Account deactivated",
    };
  }
  // ✅ Pending — amber (invited, not onboarded yet)
  if (user.is_onboarded === false) {
    return {
      label: "Pending",
      Icon: Clock,
      color: "text-amber-600 dark:text-amber-400",
      tooltip: "Invited — onboarding not completed",
    };
  }
  if (partiallyVerified && !bothVerified) {
    return {
      label: "Verify",
      Icon: Shield,
      color: "text-amber-600 dark:text-amber-400",
      tooltip: emailVerified
        ? "Email verified, phone pending"
        : "Phone verified, email pending",
    };
  }
  // ✅ Unverified — silver / muted
  if (!bothVerified) {
    return {
      label: "Unverified",
      Icon: Mail,
      color: "text-[var(--color-ink-subtle)]",
      tooltip: "Awaiting email and phone verification",
    };
  }
  return {
    label: "Active",
    Icon: CheckCircle,
    color: "text-emerald-600 dark:text-emerald-400",
    tooltip: "Fully verified and active",
  };
}

export default function UserStatusPill({ user }: { user: User }) {
  const s = getLifecycle(user);
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${s.color}`}
      title={s.tooltip}
    >
      <s.Icon size={12} weight="bold" aria-hidden="true" />
      {s.label}
    </span>
  );
}
