// src/components/users/UsersToolbar.tsx
"use client";

import { Shield, Briefcase } from "@phosphor-icons/react/ssr";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import AddUserButton from "@/components/users/AddUserButton";
import type { CategoryMode } from "@/hooks/users/useUsersList";

interface UsersToolbarProps {
  category: CategoryMode;
  setCategory: (cat: CategoryMode) => void;
  search: string;
  setSearch: (val: string) => void;
  departmentFilter: string | null;
  setDepartmentFilter: (val: string | null) => void;
  departmentOptions: { value: string; label: string }[];
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  onQuickAdd: () => void;
  onInvite: () => void;
}

export default function UsersToolbar({
  category,
  setCategory,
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

  const categoryToggle = (
    <div className="hidden sm:flex items-center gap-1 p-1 bg-[var(--color-surface)] rounded-xl border border-[var(--color-surface-border)] shadow-sm h-9">
      <button
        type="button"
        onClick={() => setCategory("staff")}
        className={`flex items-center justify-center gap-1.5 px-3 h-full rounded-lg text-xs font-semibold transition-all active:scale-95 ${
          category === "staff"
            ? "bg-[var(--color-primary)] text-white shadow-sm"
            : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
        }`}
      >
        <Briefcase size={13} aria-hidden="true" />
        <span>Staff</span>
      </button>
      <button
        type="button"
        onClick={() => setCategory("executive")}
        className={`flex items-center justify-center gap-1.5 px-3 h-full rounded-lg text-xs font-semibold transition-all active:scale-95 ${
          category === "executive"
            ? "bg-[var(--color-primary)] text-white shadow-sm"
            : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
        }`}
      >
        <Shield size={13} aria-hidden="true" />
        <span>Executive</span>
      </button>
    </div>
  );

  return (
    <ListToolbar
      leading={categoryToggle}
      metrics={metrics}
      search={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search users..."
      filterId="user-department"
      filterLabel="Department"
      filterValue={departmentFilter}
      onFilterChange={setDepartmentFilter}
      filterOptions={departmentOptions}
      showFilter={departmentOptions.length > 0}
      action={<AddUserButton onQuickAdd={onQuickAdd} onInvite={onInvite} />}
    />
  );
}
