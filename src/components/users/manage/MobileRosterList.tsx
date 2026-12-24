// src/components/users/manage/MobileRosterList.tsx
"use client";

import { Funnel as Filter } from "@phosphor-icons/react/ssr";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import UsersTable from "@/components/users/UsersTable";
import type { User } from "@/lib/types";
import React from "react";

interface MobileRosterListProps {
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
  search: string;
  onSearchChange: (v: string) => void;
  departmentFilter: string | null;
  onDepartmentFilterChange: (v: string | null) => void;
  departmentOptions: { value: string; label: string }[];
  primaryAction: React.ReactNode;
}

export default function MobileRosterList({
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
  search,
  onSearchChange,
  departmentFilter,
  onDepartmentFilterChange,
  departmentOptions,
  primaryAction,
}: MobileRosterListProps) {
  const categoryOptions = [{ value: "executive", label: "Executive" }, ...departmentOptions];

  return (
    <div className="md:hidden space-y-3 animate-in fade-in animate-duration-300">
      <MobilePageToolbar
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search users..."
        filters={
          categoryOptions.length > 0
            ? [
                {
                  id: "user-category",
                  label: "Category",
                  options: categoryOptions,
                  value: departmentFilter,
                  onChange: onDepartmentFilterChange,
                  icon: Filter,
                },
              ]
            : []
        }
        primaryAction={primaryAction}
      />
      <div className="bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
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
    </div>
  );
}
