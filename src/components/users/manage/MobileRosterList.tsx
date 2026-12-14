// src/components/users/manage/MobileRosterList.tsx
"use client";

import { Briefcase, Funnel as Filter, Shield } from "@phosphor-icons/react/ssr";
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
  category: "staff" | "executive";
  onCategoryChange: (v: "staff" | "executive") => void;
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
  category,
  onCategoryChange,
  departmentFilter,
  onDepartmentFilterChange,
  departmentOptions,
  primaryAction,
}: MobileRosterListProps) {
  const toggleTriggerIcon = category === "staff" ? Shield : Briefcase;

  return (
    <div className="md:hidden bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">
      <div className="p-3 border-b border-[var(--color-surface-border)]">
        <MobilePageToolbar
          search={search}
          onSearchChange={onSearchChange}
          searchPlaceholder="Search users..."
          segment={category}
          onSegmentChange={(v) => {
            if (v === "staff" || v === "executive") onCategoryChange(v);
          }}
          segments={[
            { id: "staff", label: "Staff", icon: Briefcase },
            { id: "executive", label: "Executive", icon: Shield },
          ]}
          segmentMenuMode="toggle"
          segmentTriggerIcon={toggleTriggerIcon}
          filters={
            departmentOptions.length > 0
              ? [
                  {
                    id: "user-department",
                    label: "Department",
                    options: departmentOptions,
                    value: departmentFilter,
                    onChange: onDepartmentFilterChange,
                    icon: Filter,
                  },
                ]
              : []
          }
          primaryAction={primaryAction}
        />
      </div>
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
