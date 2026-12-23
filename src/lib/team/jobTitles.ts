// src/lib/team/jobTitles.ts
// The approved job titles, the same matrix the server enforces
// (app/routers/user/_helpers.py). Tasks are routed to people by job title.

export const ADMIN_TITLES = ["Director", "Manager", "HR"] as const;

/** Admins aren't in a department; invites and edits record them as "Executive". */
export const ADMIN_DEPARTMENT = "Executive";

export const STAFF_DEPARTMENTS: Record<string, readonly string[]> = {
  "Fleet & Operations": ["Fleet Manager", "Dispatcher", "Driver"],
  Finance: ["Accountant", "Cashier"],
  "Sales & Contracts": ["Sales Agent", "Contracts Officer"],
};

export type TeamRole = "tenant_admin" | "tenant_staff";

export function titlesFor(role: TeamRole, department: string): readonly string[] {
  if (role === "tenant_admin") return ADMIN_TITLES;
  return STAFF_DEPARTMENTS[department] ?? [];
}
