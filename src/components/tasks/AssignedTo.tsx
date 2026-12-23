// src/app/dashboard/tasks/AssignedTo.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Tag,
  Clock,
  CheckCircle as CheckCircle2,
  Users,
  UserMinus as UserX,
  Wrench,
  Buildings as Building2,
  Briefcase,
  CurrencyDollar as DollarSign,
  Shield,
  Car,
  Archive,
  Flag,
  CaretRight,
  ArrowSquareOut as ExternalLink,
  ArrowCounterClockwise as RotateCcw,
  Funnel as Filter,
} from "@phosphor-icons/react/ssr";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import UserFilterSelector from "@/components/ui/UserFilterSelector";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, TASK_STATUS, AVATAR_TONE } from "@/lib/status";
import { getDueDateState } from "@/components/tasks/dueDateState";
import type { Task, User } from "@/lib/types";

interface AssignedToTabProps {
  tasks: Task[];
  users: User[];
  loading: boolean;
  metrics: { user: { total: number; overdue: number; completed: number } };
  search: string;
  setSearch: (val: string) => void;
  priorityFilter: string;
  setPriorityFilter: (val: string) => void;
  selectedUserId: string;
  setSelectedUserId: (val: string) => void;
  currentPage: number;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  pageSize: number;
  totalPages: number;
  filteredTasks: Task[];
  openDropdownId: number | null;
  dropdownPos: { top: number; right: number } | null;
  onToggleDropdown: (e: React.MouseEvent, taskId: number) => void;
  onStatusChange: (taskId: number, status: Task["status"]) => void;
  onArchive: (taskId: number) => void;
  onReopen: (taskId: number) => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  compliance: Shield,
  fleet: Car,
  finance: DollarSign,
  booking: Briefcase,
  hr: Users,
  operations: Building2,
  maintenance: Wrench,
  other: Tag,
};

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-[var(--color-danger)]",
  high: "bg-[var(--color-warning)]",
  medium: "bg-[var(--status-active)]",
  low: "bg-[var(--color-ink-subtle)]",
};

// ✅ Status-tinted icon box (bg + text), mirrored from StatusBadge palette.
/** Avatar tint: the task status colour, the same as its Status pill. */
const statusIconColor = (status: Task["status"]) => AVATAR_TONE[statusOf(TASK_STATUS, status).tone];

const PRIORITIES = ["urgent", "high", "medium", "low"];

const STATUS_FILTER_OPTIONS = [
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "in_progress" },
  { label: "In Review", value: "in_review" },
  { label: "Blocked", value: "blocked" },
  { label: "Completed", value: "completed" },
];

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return { text: "No date", isOverdue: false };
  const date = new Date(dateStr);
  const isOverdue = date < new Date();
  return {
    text: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    isOverdue,
  };
};

const getAssigneeName = (userId: number | null, users: User[]) => {
  if (!userId) return null;
  const user = users.find((u) => u.id === userId);
  return user?.full_name || "Unknown User";
};

const getAssigneeFirstName = (userId: number | null, users: User[]) => {
  const name = getAssigneeName(userId, users);
  if (!name) return null;
  return name.split(" ")[0];
};

const getAssigneeInitials = (userId: number | null, users: User[]) => {
  const name = getAssigneeName(userId, users);
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
};

export default function AssignedToTab({
  tasks: _tasks,
  users,
  loading,
  metrics,
  search,
  setSearch,
  priorityFilter,
  setPriorityFilter,
  selectedUserId,
  setSelectedUserId,
  currentPage,
  setCurrentPage,
  pageSize,
  totalPages: _totalPages,
  filteredTasks,
  openDropdownId: _openDropdownId,
  dropdownPos: _dropdownPos,
  onToggleDropdown: _onToggleDropdown,
  onStatusChange,
  onArchive,
  onReopen,
}: AssignedToTabProps) {
  const router = useRouter();
  const priorityOptions = PRIORITIES.map((p) => ({ label: p.charAt(0).toUpperCase() + p.slice(1), value: p }));

  // ✅ Local status filter — narrows the already-filtered list (completed tasks included).
  const [statusFilter, setStatusFilter] = useState<string>("");
  const visibleTasks = useMemo(() => {
    if (!statusFilter) return filteredTasks;
    return filteredTasks.filter((t) => t.status === statusFilter);
  }, [filteredTasks, statusFilter]);

  const toolbarMetrics: ToolbarMetric[] = [
    { label: "Total", value: metrics.user.total },
    { label: "Overdue", value: metrics.user.overdue, className: "text-rose-500" },
    { label: "Completed", value: metrics.user.completed, className: "text-emerald-500" },
  ];

  const getTaskActions = (task: Task): RowAction<Task>[] => {
    const actions: RowAction<Task>[] = [];

    if (task.status === "completed") {
      actions.push({
        label: "Reopen Task",
        icon: RotateCcw,
        variant: "primary",
        onClick: () => onReopen(task.id),
      });
    } else {
      actions.push(
        {
          label: "Mark In Progress",
          icon: Clock,
          variant: "default",
          onClick: () => onStatusChange(task.id, "in_progress"),
        },
        {
          label: "Mark Completed",
          icon: CheckCircle2,
          variant: "primary",
          onClick: () => onStatusChange(task.id, "completed"),
        }
      );
    }

    actions.push({
      label: "Archive Task",
      icon: Archive,
      variant: "danger",
      separator: true,
      onClick: () => onArchive(task.id),
    });

    return actions;
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
        <Clock className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading tasks...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full md:bg-[var(--color-surface)] md:rounded-ui md:border md:border-[var(--color-surface-border)] md:shadow-[var(--shadow-card)] animate-in fade-in duration-300">
      <MobilePageToolbar
        mobileOnly
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search tasks..."
        filters={[
          {
            id: "assigned-priority-mobile",
            label: "Priority",
            options: priorityOptions,
            value: priorityFilter || null,
            onChange: (value) => setPriorityFilter(value || ""),
            icon: Flag,
          },
          {
            id: "assigned-status-mobile",
            label: "Status",
            options: STATUS_FILTER_OPTIONS,
            value: statusFilter || null,
            onChange: (value) => setStatusFilter(value || ""),
            icon: Filter,
          },
          {
            id: "assigned-user-mobile",
            label: "Team member",
            options: users.map((user) => ({ label: user.full_name, value: user.id.toString() })),
            value: selectedUserId || null,
            onChange: (value) => setSelectedUserId(value || ""),
            icon: Users,
          },
        ]}
      />
      <div className="hidden md:block">
        <ListToolbar
          metrics={toolbarMetrics}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search tasks..."
          filterId="assigned-priority"
          filterLabel="Priority"
          filterValue={priorityFilter || null}
          onFilterChange={(value) => setPriorityFilter(value || "")}
          filterOptions={priorityOptions}
          filterIcon={Flag}
          extraActions={
            <>
              <FilterDropdown
                filterId="assigned-status"
                label="Status"
                options={STATUS_FILTER_OPTIONS}
                value={statusFilter || null}
                onChange={(value: string | null) => setStatusFilter(value || "")}
                icon={Filter}
              />
              <UserFilterSelector users={users} selectedUserId={selectedUserId} onChange={setSelectedUserId} />
            </>
          }
        />
      </div>

      <>
        <div className="block md:hidden mt-3 bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
          <CardGrid
            data={visibleTasks}
            getCardId={(task) => task.id}
            compact={true}
            cardClassName="!p-2.5 hover:!border-[var(--color-primary)]/30 hover:shadow-md transition-all duration-200"
            containerClassName="px-2 pb-2"

            renderCardHeader={({ item }) => {
              const CategoryIcon = CATEGORY_ICONS[item.category] || Tag;
              const priorityColor = PRIORITY_COLORS[item.priority] || "bg-[var(--color-ink-subtle)]";
              const iconColor = statusIconColor(item.status);
              return (
                <div
                  className="flex items-center justify-between w-full cursor-pointer"
                  onClick={() => router.push(`/dashboard/tasks/${item.id}`)}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      <div className={`w-8 h-8 rounded-ui border flex items-center justify-center ${iconColor}`}>
                        <CategoryIcon size={14} aria-hidden="true" />
                      </div>
                      <div className="absolute -top-0.5 -right-0.5">
                        <div className={`w-2 h-2 rounded-full ${priorityColor} ring-1 ring-[var(--color-surface)]`} />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--color-ink)] truncate">{item.title}</span>
                      </div>
                      <div className="flex items-center gap-0.5 mt-0.5">
                        <span className="text-3xs text-[var(--color-ink-muted)] font-medium capitalize">
                          {item.priority}
                        </span>
                        <span className="text-3xs text-[var(--color-ink-subtle)]">•</span>
                        <span className="text-3xs text-[var(--color-ink-muted)] truncate">{item.category}</span>
                      </div>
                    </div>
                  </div>

                  <CaretRight
                    size={14}
                    className="text-[var(--color-ink-subtle)] flex-shrink-0 ml-1"
                    aria-hidden="true"
                  />
                </div>
              );
            }}

            renderCardBody={({ item }) => {
              const assigneeName = getAssigneeName(item.user_id, users);
              const dateInfo = formatDate(item.due_date);
              return (
                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {assigneeName && item.user_id ? (
                        <Link
                          href={`/dashboard/users/${item.user_id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="group flex items-center gap-1.5 min-w-0 flex-1"
                        >
                          <div className="w-5 h-5 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center text-3xs font-bold text-[var(--color-primary)] flex-shrink-0">
                            {getAssigneeInitials(item.user_id, users)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-primary)] transition-colors truncate leading-tight">
                              {assigneeName}
                            </p>
                            <span className="text-3xs text-[var(--color-ink-muted)] font-medium">Assignee</span>
                          </div>
                        </Link>
                      ) : (
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--color-ink-muted)] truncate leading-tight">
                            Unassigned
                          </p>
                          <span className="text-3xs text-[var(--color-ink-muted)] font-medium">No assignee</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <Calendar size={10} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold truncate leading-tight ${
                            dateInfo.isOverdue ? "text-rose-500" : "text-[var(--color-ink)]"
                          }`}
                        >
                          {dateInfo.text}
                        </p>
                        <span className="text-3xs text-[var(--color-ink-muted)] font-medium">
                          {dateInfo.isOverdue ? "⚠️ Overdue" : "Due Date"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50 flex items-center justify-between">
                    <StatusBadge look="label" {...statusOf(TASK_STATUS, item.status)} />

                    {item.status === "completed" ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReopen(item.id);
                        }}
                        className="text-2xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <RotateCcw size={11} aria-hidden="true" />
                        Reopen
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onStatusChange(item.id, "completed");
                        }}
                        className="text-2xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
                      >
                        <CheckCircle2 size={11} aria-hidden="true" />
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              );
            }}

            rowActions={getTaskActions}
          />
        </div>

        <div className="hidden md:block">
          <div className="rounded-b-ui overflow-hidden">
            <DataTable
              data={visibleTasks}
              columns={[
                /* 1. Task — FIXED 260 — status-tinted icon + title link (hover-↗) + category */
                {
                  header: "Assignment",
                  accessorKey: "title",
                  meta: { width: 260 } as ColumnMeta,
                  cell: ({ row }) => {
                    const task = row.original;
                    const CategoryIcon = CATEGORY_ICONS[task.category] || Tag;
                    const iconColor = statusIconColor(task.status);
                    return (
                      <div className="flex items-center gap-3 min-w-0 pr-4">
                        <div
                          className={`w-9 h-9 rounded-ui border flex items-center justify-center flex-shrink-0 ${iconColor}`}
                        >
                          <CategoryIcon size={16} aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/dashboard/tasks/${task.id}`);
                            }}
                            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
                          >
                            <span className="truncate">{task.title}</span>
                            <ExternalLink
                              size={12}
                              className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                          <p className="text-xs text-[var(--color-ink-muted)] truncate capitalize flex items-center gap-1 mt-0.5">
                            <Tag size={10} aria-hidden="true" /> {task.category}
                          </p>
                        </div>
                      </div>
                    );
                  },
                },
                /* 2. Description — FLEX — takes remaining space, wraps to max 2 lines */
                {
                  header: "Description",
                  accessorKey: "description",
                  meta: { flex: true, minWidth: 260 } as ColumnMeta,
                  cell: ({ row }) => {
                    const desc = row.original.description;
                    return desc ? (
                      <span
                        className="text-sm text-[var(--color-ink-muted)] line-clamp-2 whitespace-normal break-words block pl-2 pr-4"
                        title={desc}
                      >
                        {desc}
                      </span>
                    ) : (
                      <span className="text-sm text-[var(--color-ink-subtle)] block pl-2 pr-4">—</span>
                    );
                  },
                },
                /* 3. Priority — 110 */
                {
                  header: "Priority",
                  accessorKey: "priority",
                  meta: { width: 110 } as ColumnMeta,
                  cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${PRIORITY_COLORS[row.original.priority] || "bg-[var(--color-ink-subtle)]"}`}
                      />
                      <span className="text-sm font-semibold capitalize text-[var(--color-ink)]">
                        {row.original.priority}
                      </span>
                    </div>
                  ),
                },
                /* 4. Due Date — 130 — colored date + tooltip */
                {
                  header: "Due Date",
                  accessorKey: "due_date",
                  meta: { width: 130 } as ColumnMeta,
                  cell: ({ row }) => {
                    const state = getDueDateState(row.original.due_date, row.original.status === "completed");
                    return (
                      <span className={`text-sm whitespace-nowrap ${state.cls}`} title={state.tooltip}>
                        {state.text}
                      </span>
                    );
                  },
                },
                /* 5. Status — 130 — StatusBadge */
                {
                  header: "Status",
                  accessorKey: "status",
                  meta: { width: 130 } as ColumnMeta,
                  cell: ({ row }) => <StatusBadge look="label" {...statusOf(TASK_STATUS, row.original.status)} />,
                },
                /* 6. Assignee — 160 — right-aligned — first name + avatar + tooltip */
                {
                  header: "Assigned To",
                  accessorKey: "user_id",
                  meta: { width: 160, align: "right" } as ColumnMeta,
                  cell: ({ row }) => {
                    const task = row.original;
                    const fullName = getAssigneeName(task.user_id, users);
                    const firstName = getAssigneeFirstName(task.user_id, users);
                    const isUnassigned = task.status === "unassigned" || task.user_id === null;

                    if (isUnassigned || !fullName || !task.user_id) {
                      return (
                        <div className="flex items-center justify-end">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                            <UserX size={12} weight="bold" aria-hidden="true" />
                            Unassigned
                          </span>
                        </div>
                      );
                    }

                    return (
                      <Link
                        href={`/dashboard/users/${task.user_id}`}
                        onClick={(e) => e.stopPropagation()}
                        title={fullName}
                        className="group flex items-center justify-end gap-2.5 min-w-0"
                      >
                        <span className="text-sm font-medium text-[var(--color-ink)] group-hover:text-[var(--color-primary)] transition-colors truncate">
                          {firstName}
                        </span>
                        <div className="w-7 h-7 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center text-2xs font-bold text-[var(--color-primary)] flex-shrink-0">
                          {getAssigneeInitials(task.user_id, users)}
                        </div>
                      </Link>
                    );
                  },
                },
              ]}
              rowActions={getTaskActions}
              getRowId={(task) => task.id}
              loading={loading}
              currentPage={currentPage}
              totalPages={Math.ceil(visibleTasks.length / pageSize) || 1}
              totalItems={visibleTasks.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              viewMode="desktop"
            />
          </div>
        </div>
      </>
    </div>
  );
}
