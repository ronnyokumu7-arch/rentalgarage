import type { UserRole } from "@/lib/types";

/** The only valid application home for each authenticated role. */
export function getHomePathForRole(role?: UserRole | string | null): string {
  switch (role) {
    case "super_admin":
      return "/super-admin";
    case "tenant_admin":
    case "tenant_staff":
      return "/dashboard";
    default:
      return "/login";
  }
}

/** Your own My Profile page. (userId is kept for existing callers.) */
export function getProfilePathForRole(role?: UserRole | string | null, _userId?: number | null): string {
  if (role === "super_admin") return "/super-admin/profile";
  if (role === "tenant_admin" || role === "tenant_staff") return "/dashboard/profile";
  return getHomePathForRole(role);
}
