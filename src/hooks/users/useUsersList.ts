// src/hooks/users/useUsersList.ts
import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "@/lib/notifications";
import { usersApi } from "@/lib/api/users";
import type { User } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { phoneMatches } from "@/lib/phone";

const isExecutive = (user: User) => {
  if (user.role === "super_admin" || user.role === "tenant_admin") return true;
  const execTitles = ["CEO", "Director", "General Manager", "Founder", "Founder & CEO", "Managing Director"];
  return execTitles.includes(user.job_title || "");
};

const getSortPriority = (role: string, jobTitle?: string | null) => {
  if (role === "super_admin" || role === "tenant_admin") return 1;
  if (jobTitle === "Admin" || jobTitle === "Director") return 2;
  if (["CEO", "General Manager", "Founder", "Founder & CEO"].includes(jobTitle || "")) return 3;
  if (jobTitle === "Manager") return 4;
  if (["Accountant", "Cashier", "Credit Control"].includes(jobTitle || "")) return 5;
  if (jobTitle === "HR") return 6;
  if (["Dispatcher", "Head of Operations", "Operations Manager"].includes(jobTitle || "")) return 7;
  return 8;
};

export function useUsersList() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 7;

  // ✅ SILENT-AWARE FETCH — `silent = true` skips the loading spinner.
  //    useLiveRefresh calls fetchUsers(true) → no flash on focus/visibility/interval.
  const fetchUsers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await usersApi.list();
      setUsers(data || []);
    } catch (err: any) {
      console.error("Failed to load team members:", err);
      setError(err.response?.data?.detail || "Failed to load team members");
      toast.error(APP_MESSAGES.teamMembersLoadFailed);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useLiveRefresh(fetchUsers, true, ["users"]);

  useEffect(() => {
    fetchUsers(); // initial load → silent=false → spinner shown
  }, [fetchUsers]);

  useEffect(() => {
    // ✅ user created / updated events → silent refresh (no spinner flash)
    const handleUserEvent = () => fetchUsers(true);
    window.addEventListener("user:created", handleUserEvent);
    window.addEventListener("user:updated", handleUserEvent);

    return () => {
      window.removeEventListener("user:created", handleUserEvent);
      window.removeEventListener("user:updated", handleUserEvent);
    };
  }, [fetchUsers]);

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.is_active && !u.is_suspended).length;
  const inactiveUsers = users.filter((u) => !u.is_active || u.is_suspended).length;

  const filteredUsers = useMemo(() => {
    let result = users;

    if (departmentFilter) {
      if (departmentFilter === "executive") {
        result = result.filter(isExecutive);
      } else {
        const targetDept = departmentFilter.toLowerCase().trim();
        result = result.filter((u) => u.department?.toLowerCase().trim() === targetDept);
      }
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (u) =>
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          phoneMatches(u.phone_number, q) ||
          (u.job_title && u.job_title.toLowerCase().includes(q)) ||
          (u.department && u.department.toLowerCase().includes(q))
      );
    }

    return [...result].sort((a, b) => {
      const priorityA = getSortPriority(a.role, a.job_title);
      const priorityB = getSortPriority(b.role, b.job_title);
      if (priorityA !== priorityB) return priorityA - priorityB;
      return a.full_name.localeCompare(b.full_name);
    });
  }, [users, departmentFilter, search]);

  const totalPages = Math.ceil(filteredUsers.length / pageSize) || 1;

  const paginatedUsers = useMemo(() => {
    return filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [departmentFilter, search]);

  const updateUserLocally = useCallback((updatedUser: User) => {
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === updatedUser.id);
      if (exists) {
        return prev.map((u) => (u.id === updatedUser.id ? updatedUser : u));
      }
      return [updatedUser, ...prev];
    });
  }, []);

  const removeUserLocally = useCallback((userId: number) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  }, []);

  const handleSendVerification = useCallback(async (userId: number, channel: "email" | "phone") => {
    try {
      await usersApi.sendVerification(userId, { channel });
      toast.success(APP_MESSAGE_TEMPLATES.verificationSent(channel));
      window.dispatchEvent(new CustomEvent("user:updated", { detail: { userId } }));
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGE_TEMPLATES.verificationSendFailed(channel));
    }
  }, []);

  const handleMarkVerified = useCallback(
    async (userId: number, channel: "email" | "phone") => {
      try {
        const updatedUser = await usersApi.markVerified(userId, { channel });
        updateUserLocally(updatedUser);
        toast.success(APP_MESSAGE_TEMPLATES.verifiedUserChannel(channel));
        window.dispatchEvent(new CustomEvent("user:updated", { detail: { userId } }));
      } catch (error: any) {
        toast.error(error.response?.data?.detail || APP_MESSAGE_TEMPLATES.verificationChannelMarkedFailed(channel));
      }
    },
    [updateUserLocally]
  );

  return {
    users,
    filteredUsers,
    paginatedUsers,
    loading,
    error,
    totalUsers,
    activeUsers,
    inactiveUsers,
    search,
    setSearch,
    departmentFilter,
    setDepartmentFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    refetch: () => fetchUsers(true), // After an action: re-read quietly (no spinner, list and scroll stay).
    updateUserLocally,
    removeUserLocally,
    handleSendVerification,
    handleMarkVerified,
  };
}
