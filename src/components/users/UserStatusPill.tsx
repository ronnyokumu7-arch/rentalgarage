// src/components/users/UserStatusPill.tsx
"use client";

import {
  CheckCircle,
  Star,
  Shield,
  Envelope as Mail,
  ShieldWarning as ShieldAlert,
} from "@phosphor-icons/react/ssr";
import StatusPill from "@/components/ui/StatusPill";
import type { User } from "@/lib/types";

export default function UserStatusPill({ user }: { user: User }) {
  const emailVerified = user.email_verified === true;
  const phoneVerified = user.phone_verified === true;
  const isAgencyOwner = user.is_tenant_owner === true;
  const bothVerified = emailVerified && phoneVerified;
  const partiallyVerified = emailVerified || phoneVerified;

  let statusLabel = "Active";
  let Icon = CheckCircle;
  let className = "bg-[var(--color-success-bg)] text-[var(--color-success-text)]";
  let tooltip = "Fully verified and active";

  if (isAgencyOwner) {
    statusLabel = "Agency Owner";
    Icon = Star;
    className = "bg-amber-500/10 text-amber-600 dark:text-amber-400";
    tooltip = "Primary owner of this tenant";
  } else if (bothVerified) {
    if (user.is_suspended) {
      statusLabel = "Suspended";
      Icon = ShieldAlert;
      className = "bg-[var(--color-danger-bg)] text-[var(--color-danger-text)]";
      tooltip = "Account suspended by admin";
    }
  } else if (partiallyVerified) {
    statusLabel = "Verify";
    Icon = Shield;
    className = "bg-amber-500/10 text-amber-600 dark:text-amber-400";
    tooltip = emailVerified ? "Email verified, phone pending" : "Phone verified, email pending";
  } else {
    statusLabel = "Pending";
    Icon = Mail;
    className = "bg-gray-500/10 text-gray-600 dark:text-gray-400";
    tooltip = "Awaiting email and phone verification";
  }

  return (
    <StatusPill
      label={statusLabel}
      icon={Icon}
      className={className}
      title={tooltip}
    />
  );
}
