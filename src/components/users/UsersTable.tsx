// src/components/users/UsersTable.tsx
"use client";

import { useRouter } from "next/navigation";
import { 
  Users, User as UserIcon, Envelope as Mail, Phone, Buildings as Building2, Shield, ShieldWarning as ShieldAlert,
  Briefcase, Key as KeyRound, CircleNotch as Loader2, CheckCircle, Trash as Trash2, PaperPlaneTilt as Send, Star,
  CaretRight as ChevronRight
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import UserStatusPill from "@/components/users/UserStatusPill";
import type { User } from "@/lib/types";

// Helpers
const getRoleDisplay = (role: string, department?: string | null, jobTitle?: string | null) => {
  if (role === "super_admin") return "System Admin";
  if (jobTitle) return jobTitle;
  if (department) return department;
  return "Unassigned";
};

const getRoleStyle = (role: string, jobTitle?: string | null) => {
  if (role === "super_admin" || ["CEO", "Director", "General Manager"].includes(jobTitle || "")) {
    return { color: "text-[var(--color-primary)]", Icon: Shield };
  }
  if (role === "tenant_admin" || ["Manager", "HR", "HR/Manager"].includes(jobTitle || "")) {
    return { color: "text-[var(--color-primary)]", Icon: Briefcase };
  }
  return { color: "text-[var(--color-ink-muted)]", Icon: UserIcon };
};

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const getAvatarColor = (user: User): string => {
  if (user.is_tenant_owner === true)
    return "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400";
  if (user.is_suspended === true)
    return "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400";
  if (user.is_active === false)
    return "bg-[var(--color-surface-hover)] border-[var(--color-surface-border)] text-[var(--color-ink-subtle)]";
  if (user.is_onboarded === false)
    return "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400";
  const emailV = user.email_verified === true;
  const phoneV = user.phone_verified === true;
  if (!(emailV && phoneV))
    return "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400";
  // ✅ Fully verified + active → default grey (no color — the "everything's fine" state)
  return "bg-[var(--color-surface-hover)] border-[var(--color-surface-border)] text-[var(--color-ink-subtle)]";
};

interface UsersTableProps {
  users: User[];
  allUsers?: User[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
  totalItems: number;
  pageSize: number;
  actionLoadingId: number | null;
  openDropdownId: number | null;
  setOpenDropdownId: (id: number | null) => void;
  onSuspend: (user: User) => void;
  onVerify: (userId: number) => void;
  onDelete: (userId: number) => void;
  onResetLink: (userId: number) => void;
  onSendVerification: (userId: number, channel: "email" | "phone") => void;
  currentUserRole: string;
}

export default function UsersTable({
  users, allUsers, loading, currentPage, totalPages, setCurrentPage, totalItems, pageSize,
  actionLoadingId, openDropdownId: _openDropdownId, setOpenDropdownId: _setOpenDropdownId,
  onSuspend, onVerify: _onVerify, onDelete, onResetLink, onSendVerification,
  currentUserRole
}: UsersTableProps) {
  const router = useRouter();

  const mobileList = allUsers && allUsers.length > 0 ? allUsers : users;

  const getUserActions = (user: User): RowAction<User>[] => {
    const actions: RowAction<User>[] = [
      {
        label: "View Full Profile",
        icon: UserIcon,
        onClick: () => router.push(`/dashboard/users/${user.id}`),
      },
      {
        label: "Send Reset Link",
        icon: KeyRound,
        variant: "default",
        onClick: () => onResetLink(user.id),
      },
    ];

    if (user.email_verified) {
      actions.push({
        label: "Email Verified",
        icon: CheckCircle,
        variant: "default",
        disabled: true,
        onClick: () => {},
      });
    } else {
      actions.push({
        label: "Send Email Verification",
        icon: Mail,
        variant: "default",
        onClick: () => onSendVerification(user.id, "email"),
      });
    }

    if (user.phone_number) {
      if (user.phone_verified) {
        actions.push({
          label: "Phone Verified",
          icon: CheckCircle,
          variant: "default",
          disabled: true,
          onClick: () => {},
        });
      } else {
        actions.push({
          label: "Send Phone Verification",
          icon: Send,
          variant: "default",
          onClick: () => onSendVerification(user.id, "phone"),
        });
      }
    }

    if (!(user.is_tenant_owner && currentUserRole !== "super_admin")) {
      actions.push({
        label: "Delete User",
        icon: Trash2,
        variant: "danger",
        separator: true,
        onClick: () => onDelete(user.id),
      });
    }

    return actions;
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading team...
      </div>
    );
  }

  if (users.length === 0 && mobileList.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
          <Users size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">
          No team members found
        </h3>
        <p className="text-sm text-[var(--color-ink-muted)]">Try adjusting your search or filters.</p>
      </div>
    );
  }

  return (
    <>
      {/* ✅ MOBILE: Premium User CardGrid — unchanged */}
      <div className="block md:hidden">
        <CardGrid
          data={mobileList}
          getCardId={(user) => user.id}
          compact={true}
          cardClassName="!p-2.5 hover:!border-[var(--color-primary)]/30 hover:shadow-md transition-all duration-200"
          containerClassName="px-2 pb-2"
          maxHeight="calc(100vh - 160px)"
          
          renderCardHeader={({ item }) => {
            const isAgencyOwner = item.is_tenant_owner === true;
            const emailVerified = item.email_verified === true;
            const phoneVerified = item.phone_verified === true;
            const bothVerified = emailVerified && phoneVerified;
            const partiallyVerified = emailVerified || phoneVerified;
            return (
              <div 
                className="flex items-center justify-between w-full cursor-pointer"
                onClick={() => router.push(`/dashboard/users/${item.id}`)}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="relative flex-shrink-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 flex items-center justify-center">
                      <UserIcon size={14} className="text-[var(--color-primary)]" aria-hidden="true" />
                    </div>
                    <div className="absolute -top-0.5 -right-0.5">
                      {isAgencyOwner ? (
                        <div className="w-3 h-3 rounded-full bg-amber-500/20 flex items-center justify-center ring-1 ring-[var(--color-surface)]">
                          <Star size={8} className="text-amber-500 fill-amber-500" aria-hidden="true" />
                        </div>
                      ) : bothVerified ? (
                        <div className="w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-[var(--color-surface)]" />
                      ) : partiallyVerified ? (
                        <div className="w-2 h-2 rounded-full bg-amber-500 ring-1 ring-[var(--color-surface)]" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-gray-400 ring-1 ring-[var(--color-surface)]" />
                      )}
                    </div>
                  </div>
                  
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[var(--color-ink)] truncate">
                        {item.full_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      <Building2 size={9} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                      <span className="text-[9px] text-[var(--color-ink-muted)] truncate">
                        {item.department || "Unassigned"}
                      </span>
                    </div>
                  </div>
                </div>
                
                <ChevronRight size={14} className="text-[var(--color-ink-subtle)] flex-shrink-0 ml-1" aria-hidden="true" />
              </div>
            );
          }}
          
          renderCardBody={({ item }) => {
            const emailVerified = item.email_verified === true;
            const phoneVerified = item.phone_verified === true;
            const isAgencyOwner = item.is_tenant_owner === true;
            const bothVerified = emailVerified && phoneVerified;
            const partiallyVerified = emailVerified || phoneVerified;
            const showMainAction = !isAgencyOwner && !(bothVerified && !partiallyVerified) && partiallyVerified;
            const isSuspended = item.is_suspended && bothVerified;
            return (
              <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <Mail size={10} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[var(--color-ink)] truncate leading-tight">
                        {item.email}
                      </p>
                      <span className="text-[8px] text-[var(--color-ink-muted)] font-medium">
                        {emailVerified ? '✓ Verified' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <Phone size={10} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[var(--color-ink)] truncate leading-tight">
                        {item.phone_number || "No phone"}
                      </p>
                      <span className="text-[8px] text-[var(--color-ink-muted)] font-medium">
                        {phoneVerified ? '✓ Verified' : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50 flex items-center justify-between">
                  <UserStatusPill user={item} />
                  {showMainAction && (
                    <button
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        onSuspend(item); 
                      }}
                      disabled={actionLoadingId === item.id}
                      className={`text-[10px] font-semibold flex items-center gap-1 transition-all disabled:opacity-50 ${
                        isSuspended ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {actionLoadingId === item.id ? <Loader2 size={11} className="animate-spin" aria-hidden="true" /> : <ShieldAlert size={11} aria-hidden="true" />}
                      {isSuspended ? "Reactivate" : "Suspend"}
                    </button>
                  )}
                </div>
              </div>
            );
          }}
          
          rowActions={getUserActions}
        />
      </div>

      {/* ✅ DESKTOP: Vercel grid */}
      <div className="hidden md:block">
        <DataTable
          data={users}
          columns={[
            /* 1. Name — fixed 240px */
            {
              header: "Name",
              accessorKey: "full_name",
              meta: { width: 240 } as ColumnMeta,
              cell: ({ row }) => {
                const user = row.original;
                const avatarCls = getAvatarColor(user);
                return (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${avatarCls}`}>
                      <UserIcon size={16} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dashboard/users/${user.id}`);
                        }}
                        className="text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
                      >
                        {user.full_name}
                      </button>
                    </div>
                  </div>
                );
              },
            },
            /* 2. Email — flex — mailto link */
            {
              header: "Email",
              accessorKey: "email",
              meta: { flex: true, minWidth: 220 } as ColumnMeta,
              cell: ({ row }) => {
                const user = row.original;
                if (!user.email) {
                  return (
                    <span className="flex items-center gap-1.5 text-[13px] text-[var(--color-ink-subtle)] italic">
                      <Mail size={12} className="flex-shrink-0" aria-hidden="true" />
                      —
                    </span>
                  );
                }
                return (
                  <a
                    href={`mailto:${user.email}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5 text-[13px] text-[var(--color-ink)] hover:text-[var(--color-primary)] transition-colors truncate"
                  >
                    <Mail size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                  </a>
                );
              },
            },
            /* 3. Phone — 150px — icon always present, dash when missing */
            {
              header: "Phone",
              accessorKey: "phone_number",
              meta: { width: 150 } as ColumnMeta,
              cell: ({ row }) => {
                const user = row.original;
                return (
                  <div className="flex items-center gap-2 text-[13px]">
                    <Phone
                      size={12}
                      className="text-[var(--color-ink-subtle)] flex-shrink-0"
                      aria-hidden="true"
                    />
                    {user.phone_number ? (
                      <span className="font-medium text-[var(--color-ink)]">{user.phone_number}</span>
                    ) : (
                      <span className="text-[var(--color-ink-subtle)]">—</span>
                    )}
                  </div>
                );
              },
            },
            /* 4. Role — 140px */
            {
              header: "Role",
              accessorKey: "role",
              meta: { width: 140 } as ColumnMeta,
              cell: ({ row }) => {
                const user = row.original;
                const displayRole = getRoleDisplay(user.role, user.department, user.job_title);
                const { color, Icon } = getRoleStyle(user.role, user.job_title);
                return (
                  <div className={`flex items-center gap-2 text-[13px] font-medium ${color}`}>
                    <Icon size={14} weight="regular" aria-hidden="true" />
                    <span className="truncate">{displayRole}</span>
                  </div>
                );
              },
            },
            /* 5. Department — 150px — icon always present, dash when missing */
            {
              header: "Department",
              accessorKey: "department",
              meta: { width: 150 } as ColumnMeta,
              cell: ({ row }) => {
                const user = row.original;
                return (
                  <div className="flex items-center gap-2 text-[13px]">
                    <Building2
                      size={14}
                      className="text-[var(--color-ink-subtle)] flex-shrink-0"
                      aria-hidden="true"
                    />
                    {user.department ? (
                      <span className="font-medium text-[var(--color-ink)] truncate">{user.department}</span>
                    ) : (
                      <span className="text-[var(--color-ink-subtle)]">—</span>
                    )}
                  </div>
                );
              },
            },
            /* 6. Status — 130px */
            {
              header: "Status",
              accessorKey: "status",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => <UserStatusPill user={row.original} />,
            },
            /* 7. Date Joined — 130px */
            {
              header: "Date Joined",
              accessorKey: "created_at",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => (
                <span className="text-[13px] text-[var(--color-ink-muted)] whitespace-nowrap">
                  {formatDate(row.original.created_at)}
                </span>
              ),
            },
          ]}
          rowActions={getUserActions}
          getRowId={(user) => user.id}
          loading={loading}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          viewMode="desktop"
        />
      </div>
    </>
  );
}
