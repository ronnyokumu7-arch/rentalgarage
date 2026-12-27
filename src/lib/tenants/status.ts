// src/lib/tenants/status.ts
// One agency's status as the super-admin sees it: Directory pills, avatars and the profile header.
import { Archive } from "@phosphor-icons/react";
import { SUBSCRIPTION_STATUS, type StatusInfo } from "@/lib/status";
import type { Tenant } from "@/lib/types";

export function agencyStatus(tenant: Tenant): StatusInfo {
  const status = tenant.effective_status;
  if (status === "vaulted" || tenant.is_archived) return { label: "Vaulted", tone: "neutral", icon: Archive };
  if (status === "suspended" || tenant.suspended_at || tenant.subscription_status === "suspended")
    return SUBSCRIPTION_STATUS.suspended;
  if (status === "trial" || tenant.is_trial) return SUBSCRIPTION_STATUS.trial;
  if (status === "attention")
    return { label: "Attention", tone: "warning", hint: "Needs a look from the platform team" };
  return SUBSCRIPTION_STATUS.active;
}

/** "pay_as_you_go" → "Pay as you go"; empty → "Starter". */
export function planLabel(plan: string | null | undefined): string {
  const words = (plan || "starter").replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}
