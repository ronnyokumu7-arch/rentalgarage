// src/components/settings/UserManagementSettings.tsx
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useEffect, useState } from "react";
import {
  Plus,
  CircleNotch as Loader2,
  Trash,
  ShieldWarning as ShieldAlert,
  UserCheck,
  Users as UsersIcon,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { confirmAction } from "@/lib/utils/confirmAction";
import { usersApi } from "@/lib/api/users";
import InviteUserModal from "@/components/users/InviteUserModal";
import TeamMembersTable, { memberStatus, type TeamMember } from "@/components/settings/TeamMembersTable";
import { AVATAR_TONE } from "@/lib/status";
import StatusBadge from "@/components/ui/StatusBadge";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { memberEmail, NO_EMAIL_YET } from "@/lib/team/memberEmail";
import PersonName from "@/components/ui/PersonName";

type User = TeamMember;
type InviteData = Parameters<React.ComponentProps<typeof InviteUserModal>["onSubmit"]>[0];

const inviteError = (error: unknown) => {
  const detail = (error as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((e: { msg?: string }) => e.msg).join(", ");
  return typeof detail === "string" ? detail : APP_MESSAGES.inviteGenerationFailed;
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase() || "?";

export default function UserManagementSettings() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const [inviteLoading, setInviteLoading] = useState(false);

  const fetchUsers = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await usersApi.list();
      setUsers(data);
    } catch {
      if (!silent) toast.error(APP_MESSAGES.teamMembersLoadFailed);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useLiveRefresh(fetchUsers, true, ["users"]);

  // Same as the Team page: name + phone + role; the person adds their own
  // email and password when they open the link.
  const handleInvite = async (data: InviteData) => {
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
      fetchUsers(true);
    } catch (error: unknown) {
      toast.error(inviteError(error));
    } finally {
      setInviteLoading(false);
    }
  };

  const handleCloseInvite = () => {
    setShowInviteModal(false);
    setInviteLink(null);
  };

  const handleSuspend = async (userId: number) => {
    try {
      await usersApi.suspend(userId, "Suspended via Settings");
      toast.success(APP_MESSAGES.toastUserSuspended);
      fetchUsers();
    } catch {
      toast.error(APP_MESSAGES.toastFailedToSuspendUser);
    }
  };

  // Only for members who haven't accepted their invite: nothing to keep.
  const handleDelete = async (member: TeamMember) => {
    if (!(await confirmAction(`Delete ${member.full_name}? Their invite link stops working. This can't be undone.`)))
      return;
    try {
      await usersApi.delete(member.id);
      toast.success(APP_MESSAGES.toastUserDeletedSuccessfully);
      fetchUsers(true);
    } catch {
      toast.error(APP_MESSAGES.toastFailedToDeleteUser);
    }
  };

  const handleReactivate = async (userId: number) => {
    try {
      await usersApi.reactivate(userId);
      toast.success(APP_MESSAGES.toastUserReactivated);
      fetchUsers();
    } catch {
      toast.error(APP_MESSAGES.toastFailedToReactivateUser);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in animate-duration-300">
      {/* ─── Toolbar ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">
            {users.length} {users.length === 1 ? "member" : "members"}
          </span>
        </div>
        <button
          onClick={() => {
            setShowInviteModal(true);
            setInviteLink(null);
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-ui text-xs sm:text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all active:scale-95 shadow-[var(--shadow-md)] shadow-[var(--color-primary)]/20"
        >
          <Plus size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Invite User</span>
          <span className="sm:hidden">Invite</span>
        </button>
      </div>

      {/* ─── Empty state ────────────────────────────────────────── */}
      {users.length === 0 ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui p-12 text-center">
          <div className="w-14 h-14 rounded-ui bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center mx-auto mb-4">
            <UsersIcon size={24} aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-[var(--color-ink)] mb-1">No team members yet</h3>
          <p className="text-sm text-[var(--color-ink-muted)] max-w-xs mx-auto">
            Invite your first team member to start collaborating.
          </p>
        </div>
      ) : (
        <>
          {/* ─── Mobile: Card list ───────────────────────────────── */}
          <div className="md:hidden space-y-2">
            {users.map((user) => {
              const isPending = !user.is_onboarded;
              // The avatar takes the member's status colour, the same as the desktop table.
              const status = memberStatus(user);
              return (
                <div
                  key={user.id}
                  className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui p-4 shadow-sm"
                >
                  {/* Top row: avatar + name + status */}
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-ui border flex items-center justify-center font-bold text-xs shrink-0 ${AVATAR_TONE[status.tone]}`}
                      title={status.label}
                    >
                      {getInitials(user.full_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-bold text-[var(--color-ink)] truncate">
                          <PersonName name={user.full_name} />
                        </p>
                        {isPending && <StatusBadge label="Pending" tone="warning" size="sm" />}
                      </div>
                      <p className="text-xs text-[var(--color-ink-muted)] truncate mt-0.5">
                        {memberEmail(user.email) ?? NO_EMAIL_YET}
                      </p>
                    </div>
                    <StatusBadge {...memberStatus(user)} size="sm" className="shrink-0" />
                  </div>

                  {/* Details row */}
                  <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--color-ink)] truncate">
                        {user.job_title || "No Title"}
                      </p>
                      <p className="text-2xs text-[var(--color-ink-muted)] truncate">
                        {user.department || "No Department"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {user.is_suspended ? (
                        <button
                          onClick={() => handleReactivate(user.id)}
                          className="p-2 rounded-ui hover:bg-success-bg text-success-text transition-colors"
                          title="Reactivate"
                        >
                          <UserCheck size={15} aria-hidden="true" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSuspend(user.id)}
                          className="p-2 rounded-ui hover:bg-warning-bg text-warning-text transition-colors"
                          title="Suspend"
                        >
                          <ShieldAlert size={15} aria-hidden="true" />
                        </button>
                      )}
                      {isPending && (
                        <button
                          onClick={() => handleDelete(user)}
                          className="p-2 rounded-ui hover:bg-danger-bg text-danger-text transition-colors"
                          title="Delete"
                          aria-label={`Delete ${user.full_name}`}
                        >
                          <Trash size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ─── Desktop: shared table ───────────────────────────── */}
          <div className="hidden md:block bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-[var(--shadow-card)] overflow-hidden">
            <TeamMembersTable
              users={users}
              getInitials={getInitials}
              onSuspend={handleSuspend}
              onReactivate={handleReactivate}
              onDelete={handleDelete}
            />
          </div>
        </>
      )}

      {/* ─── Invite Modal (the same one as the Team page) ─────────── */}
      <InviteUserModal
        isOpen={showInviteModal}
        onClose={handleCloseInvite}
        onSubmit={handleInvite}
        loading={inviteLoading}
        inviteLink={inviteLink}
      />
    </div>
  );
}
