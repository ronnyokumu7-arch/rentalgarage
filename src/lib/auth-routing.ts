import type { UserRole } from "@/lib/types";

/** The only valid application home for each authenticated role. */
export function getHomePathForRole(role?: UserRole | string | null): string {
  switch (role) {
    case "investor":
      return "/investor/dashboard";
    case "super_admin":
      return "/super-admin";
    case "tenant_admin":
    case "tenant_staff":
      return "/dashboard";
    default:
      return "/login";
  }
}

export function getProfilePathForRole(role?: UserRole | string | null, userId?: number | null): string {
  if (role === "investor") return "/investor/settings";
  if (role === "super_admin" && userId) return `/super-admin/users/${userId}`;
  if (userId) return `/dashboard/users/${userId}`;
  return getHomePathForRole(role);
}
