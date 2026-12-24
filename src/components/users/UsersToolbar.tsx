// src/components/users/UsersToolbar.tsx
"use client";

import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import AddUserButton from "@/components/users/AddUserButton";
import type { TeamRoleChoice } from "@/components/users/RoleChoiceSummary";

interface UsersToolbarProps {
  search: string;
  setSearch: (val: string) => void;
  departmentFilter: string | null;
  setDepartmentFilter: (val: string | null) => void;
  departmentOptions: { value: string; label: string }[];
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  onQuickAdd: (role: TeamRoleChoice) => void;
  onInvite: (role: TeamRoleChoice) => void;
}

export default function UsersToolbar({
  search,
  setSearch,
  departmentFilter,
  setDepartmentFilter,
  departmentOptions,
  totalUsers,
  activeUsers,
  inactiveUsers,
  onQuickAdd,
  onInvite,
}: UsersToolbarProps) {
  const metrics: ToolbarMetric[] = [
    { label: "Team", value: totalUsers },
    { label: "Active", value: activeUsers, className: "text-[var(--color-success-text)]" },
    { label: "Inactive", value: inactiveUsers, className: "text-[var(--color-danger-text)]" },
  ];

  // ✅ Single Category filter — Executive first, then departments.
  //    "All Categories" (clear → null) is rendered automatically by FilterDropdown
  //    via allowClear (default true).
  const categoryOptions = [{ value: "executive", label: "Executive" }, ...departmentOptions];

  return (
    <ListToolbar
      metrics={metrics}
      search={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search users..."
      filterId="user-category"
      filterLabel="Category"
      filterValue={departmentFilter}
      onFilterChange={setDepartmentFilter}
      filterOptions={categoryOptions}
      showFilter={categoryOptions.length > 0}
      action={<AddUserButton onQuickAdd={onQuickAdd} onInvite={onInvite} />}
    />
  );
}
