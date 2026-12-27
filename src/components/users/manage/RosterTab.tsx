// src/components/users/manage/RosterTab.tsx
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useMemo, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import toast from "@/lib/notifications";
import { buildCurrentOriginUrl } from "@/lib/public-links";
import { usersApi } from "@/lib/api/users";
import type { User } from "@/lib/types";
import { useAuth } from "@/context/auth-context";
import { useUsersList } from "@/hooks/users/useUsersList";
import { confirmAction } from "@/lib/utils/confirmAction";

import DesktopRosterList from "@/components/users/manage/DesktopRosterList";
import MobileRosterList from "@/components/users/manage/MobileRosterList";
import AddUserButton from "@/components/users/AddUserButton";
import { copyText } from "@/lib/utils/clipboard";
import type { TeamRoleChoice } from "@/components/users/RoleChoiceSummary";

const QuickInviteModal = dynamic(() => import("@/components/users/QuickInviteModal"), {
  ssr: false,
  loading: () => null,
});

const InviteUserModal = dynamic(() => import("@/components/users/InviteUserModal"), {
  ssr: false,
  loading: () => null,
});

interface ApiError {
  response?: {
    data?: {
      detail?: string | Array<{ msg: string }>;
    };
  };
}

const getErrorMessage = (error: ApiError | unknown, fallback: string) => {
  const err = error as ApiError;
  const detail = err.response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((e) => e.msg).join(", ");
  }
  return typeof detail === "string" ? detail : fallback;
};

export default function RosterTab() {
  const { user } = useAuth();

  const {
    users,
    paginatedUsers,
    filteredUsers,
    loading,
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
    updateUserLocally,
    removeUserLocally,
  } = useUsersList();

  // SSR-safe viewport check
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // ✅ SIMPLIFIED: The hook already handles search and department filtering.
  // We just switch between paginated (desktop) and unpaginated filtered (mobile).
  const displayUsers = useMemo(() => {
    return isMobile ? filteredUsers : paginatedUsers;
  }, [isMobile, filteredUsers, paginatedUsers]);

  // Local Interaction State — Add Manually flow
  const [showAddManually, setShowAddManually] = useState(false);
  // Role picked in the Add Member menu, handed to whichever window opens.
  const [addRole, setAddRole] = useState<TeamRoleChoice | null>(null);
  const openAddManually = useCallback((role: TeamRoleChoice) => {
    setAddRole(role);
    setShowAddManually(true);
  }, []);
  const openInvite = useCallback((role: TeamRoleChoice) => {
    setAddRole(role);
    setShowInvite(true);
  }, []);
  const [addManuallyLoading, setAddManuallyLoading] = useState(false);
  const [addManuallySuccess, setAddManuallySuccess] = useState<string | null>(null);

  // Local Interaction State — Invite User flow
  const [showInvite, setShowInvite] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  // Derived Department Options
  const departmentOptions = useMemo(() => {
    const depts = new Set<string>();
    users.forEach((u) => {
      if (u.department) depts.add(u.department);
    });
    return Array.from(depts)
      .sort()
      .map((d) => ({ value: d, label: d }));
  }, [users]);

  // ─── ADD MANUALLY (admin fills everything → account ready immediately) ─────
  const handleAddManuallySubmit = useCallback(
    async (data: {
      full_name: string;
      email: string;
      phone_number?: string;
      role: "tenant_admin" | "tenant_staff";
      department: string;
      job_title: string;
      password: string;
    }) => {
      setAddManuallyLoading(true);
      try {
        const payload = {
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number?.trim() || undefined,
          department: data.department,
          job_title: data.job_title,
          password: data.password,
          role: data.role,
          is_active: true,
        };

        const newUser = await usersApi.create(payload);
        updateUserLocally(newUser);
        setAddManuallySuccess(`Account created! Credentials emailed to ${data.email}`);

        window.dispatchEvent(new CustomEvent("user:created"));
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCreateAccount));
      } finally {
        setAddManuallyLoading(false);
      }
    },
    [updateUserLocally]
  );

  const handleCloseAddManually = useCallback(() => {
    setShowAddManually(false);
    setAddManuallySuccess(null);
  }, []);

  // ─── INVITE USER (name + phone + locked role → user completes onboarding) ──
  const handleInviteSubmit = useCallback(
    async (data: {
      full_name: string;
      phone_number?: string;
      role: "tenant_admin" | "tenant_staff";
      department: string;
      job_title: string;
    }) => {
      setInviteLoading(true);
      try {
        const result = await usersApi.createInvite({
          full_name: data.full_name.trim(),
          phone_number: data.phone_number?.trim() || undefined,
          role: data.role,
          department: data.department,
          job_title: data.job_title,
        });
        setInviteLink(result.invite_link);

        window.dispatchEvent(new CustomEvent("user:created"));
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.inviteGenerationFailed));
      } finally {
        setInviteLoading(false);
      }
    },
    []
  );

  const handleCloseInvite = useCallback(() => {
    setShowInvite(false);
    setInviteLink(null);
  }, []);

  // ─── Row Action Handlers ─────────────────────────────────────────────────
  const handleSuspend = useCallback(
    async (userToSuspend: User) => {
      setActionLoadingId(userToSuspend.id);
      try {
        if (userToSuspend.is_suspended) {
          await usersApi.reactivate(userToSuspend.id);
          toast.success(APP_MESSAGES.toastUserReactivatedSuccessfully);
        } else {
          await usersApi.suspend(userToSuspend.id, "Suspended via Team Management");
          toast.success(APP_MESSAGES.userSuspended);
        }
        updateUserLocally({
          ...userToSuspend,
          is_suspended: !userToSuspend.is_suspended,
          is_active: userToSuspend.is_suspended,
        });

        window.dispatchEvent(new CustomEvent("user:updated", { detail: { userId: userToSuspend.id } }));
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastActionFailed));
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    [updateUserLocally]
  );

  const handleVerify = useCallback(
    async (userId: number) => {
      setActionLoadingId(userId);
      try {
        await usersApi.update(userId, { is_onboarded: true });
        toast.success(APP_MESSAGES.toastUserVerifiedSuccessfully);
        const updatedUser = users.find((u) => u.id === userId);
        if (updatedUser) updateUserLocally({ ...updatedUser, is_onboarded: true });

        window.dispatchEvent(new CustomEvent("user:updated", { detail: { userId } }));
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToVerifyUser));
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    [users, updateUserLocally]
  );

  const handleResetLink = useCallback(async (userId: number) => {
    setActionLoadingId(userId);
    try {
      await usersApi.sendResetLink(userId, { send_to_email: true, send_to_phone: false });
      toast.success(APP_MESSAGES.toastResetLinkSentToUserAposSEmail);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToSendResetLink));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  }, []);

  const handleSendVerification = useCallback(async (userId: number, channel: "email" | "phone") => {
    setActionLoadingId(userId);
    try {
      const response = await usersApi.sendVerification(userId, { channel });
      if (channel === "phone" && response.shareable_message) {
        const message = response.verification_link
          ? response.shareable_message.replace(
              response.verification_link,
              buildCurrentOriginUrl(response.verification_link)
            )
          : response.shareable_message;
        await copyText(message);
        toast.success(APP_MESSAGES.toastVerificationMessageCopiedToClipboard);
      } else {
        toast.success(APP_MESSAGE_TEMPLATES.verificationSent(channel));
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGE_TEMPLATES.verificationSendFailed(channel)));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  }, []);

  const handleDelete = useCallback(
    async (userId: number) => {
      if (!(await confirmAction("Are you sure you want to permanently delete this user? This action cannot be undone."))) {
        return;
      }
      setActionLoadingId(userId);
      try {
        await usersApi.delete(userId);
        toast.success(APP_MESSAGES.toastUserDeletedSuccessfully);
        removeUserLocally(userId);

        window.dispatchEvent(new CustomEvent("user:updated", { detail: { userId } }));
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToDeleteUser));
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    [removeUserLocally]
  );

  return (
    <>
      <MobileRosterList
        users={displayUsers}
        loading={loading}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        totalPages={totalPages}
        totalItems={displayUsers.length}
        pageSize={7}
        actionLoadingId={actionLoadingId}
        openDropdownId={openDropdownId}
        setOpenDropdownId={setOpenDropdownId}
        onSuspend={handleSuspend}
        onVerify={handleVerify}
        onResetLink={handleResetLink}
        onSendVerification={handleSendVerification}
        onDelete={handleDelete}
        currentUserRole={user?.role || "tenant_staff"}
        search={search}
        onSearchChange={setSearch}
        departmentFilter={departmentFilter}
        onDepartmentFilterChange={setDepartmentFilter}
        departmentOptions={departmentOptions}
        primaryAction={<AddUserButton onQuickAdd={openAddManually} onInvite={openInvite} />}
      />

      <DesktopRosterList
        users={displayUsers}
        loading={loading}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        totalPages={totalPages}
        totalItems={filteredUsers.length}
        pageSize={7}
        actionLoadingId={actionLoadingId}
        openDropdownId={openDropdownId}
        setOpenDropdownId={setOpenDropdownId}
        onSuspend={handleSuspend}
        onVerify={handleVerify}
        onResetLink={handleResetLink}
        onSendVerification={handleSendVerification}
        onDelete={handleDelete}
        currentUserRole={user?.role || "tenant_staff"}
        search={search}
        setSearch={setSearch}
        departmentFilter={departmentFilter}
        setDepartmentFilter={setDepartmentFilter}
        departmentOptions={departmentOptions}
        totalUsers={totalUsers}
        activeUsers={activeUsers}
        inactiveUsers={inactiveUsers}
        onQuickAdd={openAddManually}
        onInvite={openInvite}
      />

      {/* Add Manually Modal */}
      <QuickInviteModal
        isOpen={showAddManually}
        onClose={handleCloseAddManually}
        onSubmit={handleAddManuallySubmit}
        loading={addManuallyLoading}
        successMessage={addManuallySuccess}
        initialRole={addRole}
      />

      {/* Invite User Modal */}
      <InviteUserModal
        isOpen={showInvite}
        onClose={handleCloseInvite}
        onSubmit={handleInviteSubmit}
        loading={inviteLoading}
        inviteLink={inviteLink}
        initialRole={addRole}
      />
    </>
  );
}
