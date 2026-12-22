// src/lib/profile/roles.ts
// Plain words for a staff member's role on My Profile.
import type { User } from "@/lib/types";

export function roleLabel(user: Pick<User, "role" | "is_tenant_owner">): string {
  if (user.role === "super_admin") return "Platform admin";
  if (user.is_tenant_owner) return "Agency owner";
  if (user.role === "tenant_admin") return "Agency admin";
  return "Team member";
}
