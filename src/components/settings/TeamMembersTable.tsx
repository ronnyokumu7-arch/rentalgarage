// src/components/settings/TeamMembersTable.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ShieldWarning as ShieldAlert, Trash, UserCheck } from "@phosphor-icons/react/ssr";
import DataTable, { type ColumnMeta, type RowAction } from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE, type StatusInfo } from "@/lib/status";
import TableLink from "@/components/ui/TableLink";
import { memberEmail, NO_EMAIL_YET } from "@/lib/team/memberEmail";
import PersonName from "@/components/ui/PersonName";

export interface TeamMember {
  id: number;
  full_name: string;
  email: string;
  role: string;
  department?: string | null;
  job_title?: string | null;
  is_active: boolean;
  is_suspended: boolean;
  is_onboarded?: boolean;
  invite_token?: string | null;
}

interface TeamMembersTableProps {
  users: TeamMember[];
  getInitials: (name: string) => string;
  onSuspend: (id: number) => void;
  onReactivate: (id: number) => void;
  /** Delete for good: offered only while the member hasn't accepted their invite. */
  onDelete?: (member: TeamMember) => void;
}

const STATUS: Record<"suspended" | "active" | "inactive", StatusInfo> = {
  suspended: { label: "Suspended", tone: "danger", icon: ShieldAlert },
  active: { label: "Active", tone: "success" },
  inactive: { label: "Inactive", tone: "neutral" },
};

export const memberStatus = (u: TeamMember) =>
  u.is_suspended ? STATUS.suspended : u.is_active ? STATUS.active : STATUS.inactive;

/** Desktop list of team members in Settings → User management. */
export default function TeamMembersTable({
  users,
  getInitials,
  onSuspend,
  onReactivate,
  onDelete,
}: TeamMembersTableProps) {
  const columns: ColumnDef<TeamMember, any>[] = [
    {
      id: "user",
      header: "User",
      accessorKey: "full_name",
      meta: { flex: true, minWidth: 260 } as ColumnMeta,
      cell: ({ row }) => {
        const u = row.original;
        // The avatar takes the member's status colour, the same as their Status pill.
        const status = memberStatus(u);
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-ui border flex items-center justify-center font-bold text-xs shrink-0 ${AVATAR_TONE[status.tone]}`}
              title={status.label}
            >
              {getInitials(u.full_name)}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-[var(--color-ink)] flex items-center gap-2">
                <TableLink href={`/dashboard/users/${u.id}`}>
                  <PersonName name={u.full_name} />
                </TableLink>
                {!u.is_onboarded && <StatusBadge label="Pending" tone="warning" size="sm" />}
              </div>
              <div className="text-xs text-[var(--color-ink-muted)] truncate">
                {memberEmail(u.email) ?? NO_EMAIL_YET}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      id: "role",
      header: "Role & Department",
      accessorFn: (u) => u.job_title ?? "",
      meta: { width: 240 } as ColumnMeta,
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="text-[var(--color-ink)] truncate">{row.original.job_title || "No Title"}</div>
          <div className="text-xs text-[var(--color-ink-muted)] truncate">
            {row.original.department || "No Department"}
          </div>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (u) => memberStatus(u).label,
      meta: { width: 140 } as ColumnMeta,
      cell: ({ row }) => {
        return <StatusBadge {...memberStatus(row.original)} />;
      },
    },
  ];

  const rowActions = (u: TeamMember): RowAction<TeamMember>[] => [
    u.is_suspended
      ? { label: "Reactivate", icon: UserCheck, variant: "primary", onClick: () => onReactivate(u.id) }
      : { label: "Suspend", icon: ShieldAlert, variant: "danger", onClick: () => onSuspend(u.id) },
    ...(onDelete && !u.is_onboarded
      ? [{ label: "Delete", icon: Trash, variant: "danger" as const, separator: true, onClick: () => onDelete(u) }]
      : []),
  ];

  return <DataTable data={users} columns={columns} rowActions={rowActions} getRowId={(u) => u.id} />;
}
