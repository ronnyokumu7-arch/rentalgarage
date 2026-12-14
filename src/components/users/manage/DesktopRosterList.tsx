// src/components/users/manage/DesktopRosterList.tsx
"use client";

import UsersToolbar from "@/components/users/UsersToolbar";
import UsersTable from "@/components/users/UsersTable";
import type { User } from "@/lib/types";

interface DesktopRosterListProps {
  users: User[];
  loading: boolean;
  currentPage: number;
  setCurrentPage: (p: number) => void;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  actionLoadingId: number | null;
  openDropdownId: number | null;
  setOpenDropdownId: (id: number | null) => void;
  onSuspend: (user: User) => void;
  onVerify: (userId: number) => void;
  onResetLink: (userId: number) => void;
  onSendVerification: (userId: number, channel: "email" | "phone") => void;
  onDelete: (userId: number) => void;
  currentUserRole: string;
  category: "staff" | "executive";
  setCategory: (v: "staff" | "executive") => void;
  search: string;
  setSearch: (v: string) => void;
  departmentFilter: string | null;
  setDepartmentFilter: (v: string | null) => void;
  departmentOptions: { value: string; label: string }[];
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  onQuickAdd: () => void;
  onInvite: () => void;
}

export default function DesktopRosterList({
  users,
  loading,
  currentPage,
  setCurrentPage,
  totalPages,
  totalItems,
  pageSize,
  actionLoadingId,
  openDropdownId,
  setOpenDropdownId,
  onSuspend,
  onVerify,
  onResetLink,
  onSendVerification,
  onDelete,
  currentUserRole,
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
}: DesktopRosterListProps) {
  return (
    <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">
      <UsersToolbar
        category={category}
        setCategory={setCategory}
        search={search}
        setSearch={setSearch}
        departmentFilter={departmentFilter}
        setDepartmentFilter={setDepartmentFilter}
        departmentOptions={departmentOptions}
        totalUsers={totalUsers}
        activeUsers={activeUsers}
        inactiveUsers={inactiveUsers}
        onQuickAdd={onQuickAdd}
        onInvite={onInvite}
      />
      <UsersTable
        users={users}
        loading={loading}
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={setCurrentPage}
        totalItems={totalItems}
        pageSize={pageSize}
        actionLoadingId={actionLoadingId}
        openDropdownId={openDropdownId}
        setOpenDropdownId={setOpenDropdownId}
        onSuspend={onSuspend}
        onVerify={onVerify}
        onResetLink={onResetLink}
        onSendVerification={onSendVerification}
        onDelete={onDelete}
        currentUserRole={currentUserRole}
      />
    </div>
  );
}
