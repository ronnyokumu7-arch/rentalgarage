// src/app/dashboard/tasks/TasksTab.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Tag,
  Clock,
  CheckCircle as CheckCircle2,
  User as UserIcon,
  Users,
  Wrench,
  Buildings as Building2,
  Briefcase,
  CurrencyDollar as DollarSign,
  Shield,
  Car,
  Archive,
  Flag,
  Plus,
  PencilSimple as Pencil,
  CaretRight,
  ArrowSquareOut as ExternalLink,
  UserPlus,
  Check,
} from "@phosphor-icons/react/ssr";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import OverlayPortal from "@/components/ui/OverlayPortal";
import OverlayBackdrop from "@/components/ui/OverlayBackdrop";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, TASK_STATUS, AVATAR_TONE } from "@/lib/status";
import { getDueDateState } from "@/components/tasks/dueDateState";
import type { Task, User } from "@/lib/types";

interface TasksTabProps {
  tasks: Task[];
  users: User[];
  loading: boolean;
  metrics: { totalActive: number; overdue: number; unassigned: number };
  search: string;
  setSearch: (val: string) => void;
  priorityFilter: string;
  setPriorityFilter: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  currentPage: number;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  pageSize: number;
  totalPages: number;
  filteredTasks: Task[];
  openDropdownId: number | null;
  dropdownPos: { top: number; right: number } | null;
  onToggleDropdown: (e: React.MouseEvent, taskId: number) => void;
  onAssign: (taskId: number, userId: number) => void;
  onClaim: (taskId: number) => void;
  onStatusChange: (taskId: number, status: Task["status"]) => void;
  onArchive: (taskId: number) => void;
  onOpenCreateModal: () => void;
  onEdit: (task: Task) => void;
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

const CATEGORIES = ["fleet", "finance", "hr", "booking", "compliance", "maintenance", "operations", "other"];
const PRIORITIES = ["urgent", "high", "medium", "low"];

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

export default function TasksTab({
  tasks,
  users,
  loading,
  metrics,
  search,
  setSearch,
  priorityFilter,
  setPriorityFilter,
  categoryFilter,
  setCategoryFilter,
  currentPage,
  setCurrentPage,
  pageSize,
  totalPages,
  filteredTasks,
  openDropdownId: _openDropdownId,
  dropdownPos: _dropdownPos,
  onToggleDropdown: _onToggleDropdown,
  onAssign,
  onClaim,
  onStatusChange,
  onArchive,
  onOpenCreateModal,
  onEdit,
}: TasksTabProps) {
  const router = useRouter();

  // ── Inline assign picker state ──────────────────────────────────────────
  const [assignTaskId, setAssignTaskId] = useState<number | null>(null);
  const [assignPos, setAssignPos] = useState<{ top: number; right: number } | null>(null);

  useEffect(() => {
    if (assignTaskId === null) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(`[data-assign-picker="${assignTaskId}"]`)) {
        setAssignTaskId(null);
        setAssignPos(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [assignTaskId]);

  useEffect(() => {
    if (assignTaskId === null) return;
    const close = () => {
      setAssignTaskId(null);
      setAssignPos(null);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [assignTaskId]);

  const openAssignPicker = (e: React.MouseEvent, taskId: number) => {
    e.stopPropagation();
    if (assignTaskId === taskId) {
      setAssignTaskId(null);
      setAssignPos(null);
      return;
    }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setAssignPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
    setAssignTaskId(taskId);
  };

  const handlePickAssignee = (taskId: number, userId: number) => {
    onAssign(taskId, userId);
    setAssignTaskId(null);
    setAssignPos(null);
  };

  const priorityOptions = PRIORITIES.map((p) => ({ label: p.charAt(0).toUpperCase() + p.slice(1), value: p }));
  const categoryOptions = CATEGORIES.map((c) => ({ label: c.charAt(0).toUpperCase() + c.slice(1), value: c }));

  const toolbarMetrics: ToolbarMetric[] = [
    { label: "Active", value: metrics.totalActive },
    { label: "Overdue", value: metrics.overdue, className: "text-[var(--color-danger-text)]" },
    { label: "Unassigned", value: metrics.unassigned, className: "text-[var(--color-warning-text)]" },
  ];

  const getTaskActions = (task: Task): RowAction<Task>[] => {
    const isUnassigned = task.user_id === null;
    const actions: RowAction<Task>[] = [];

    if (isUnassigned) {
      actions.push(
        {
          label: "Claim Task",
          icon: UserIcon,
          variant: "primary",
          onClick: () => onClaim(task.id),
        },
        {
          label: "Assign Task",
          icon: UserPlus,
          variant: "default",
          onClick: (t) => {
            // Row-action handlers receive the item; open the picker anchored
            // to the row-action trigger via a synthetic click target.
            const el = document.querySelector(`[data-task-row="${t.id}"]`) as HTMLElement | null;
            const rect = el?.getBoundingClientRect();
            if (rect) {
              setAssignPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
            }
            setAssignTaskId(t.id);
          },
        }
      );
    } else if (task.status !== "completed") {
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

    actions.push(
      {
        label: "Edit Task",
        icon: Pencil,
        variant: "default",
        separator: true,
        onClick: () => onEdit(task),
      },
      {
        label: "Archive Task",
        icon: Archive,
        variant: "danger",
        onClick: () => onArchive(task.id),
      }
    );

    return actions;
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
        <Clock className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading tasks...
      </div>
    );
  }

  // Empty list: keep the toolbar so New Task and the search stay reachable.
  const filtering = !!search || !!priorityFilter || !!categoryFilter;
  const emptyState =
    tasks.length === 0 ? (
      <div className="p-12 text-center">
        <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">
          {filtering ? "No tasks match" : "All Caught Up!"}
        </h3>
        <p className="text-sm text-[var(--color-ink-muted)] max-w-md mx-auto">
          {filtering ? "Try a different search or filter." : "No active tasks found."}
        </p>
      </div>
    ) : null;

  return (
    <div className="flex flex-col h-full md:bg-[var(--color-surface)] md:rounded-ui md:border md:border-[var(--color-surface-border)] md:shadow-[var(--shadow-card)] animate-in fade-in duration-300">
      <MobilePageToolbar
        mobileOnly
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search tasks..."
        filters={[
          {
            id: "task-priority-mobile",
            label: "Priority",
            options: priorityOptions,
            value: priorityFilter || null,
            onChange: (value) => setPriorityFilter(value || ""),
            icon: Flag,
          },
          {
            id: "task-category-mobile",
            label: "Category",
            options: categoryOptions,
            value: categoryFilter || null,
            onChange: (value) => setCategoryFilter(value || ""),
            icon: Tag,
          },
        ]}
        primaryAction={
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="w-full h-10 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-[0.99]"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            New Task
          </button>
        }
      />
      <div className="hidden md:block">
        <ListToolbar
          metrics={toolbarMetrics}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search tasks..."
          filterId="task-priority"
          filterLabel="Priority"
          filterValue={priorityFilter || null}
          onFilterChange={(value) => setPriorityFilter(value || "")}
          filterOptions={priorityOptions}
          filterIcon={Flag}
          extraActions={
            <FilterDropdown
              filterId="task-category"
              label="Category"
              options={categoryOptions}
              value={categoryFilter || null}
              onChange={(value: string | null) => setCategoryFilter(value || "")}
              icon={Tag}
            />
          }
          action={
            <button
              onClick={onOpenCreateModal}
              className="h-10 px-4 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-shrink-0 cursor-pointer touch-manipulation active:scale-[0.98]"
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
              New Task
            </button>
          }
        />
      </div>

      {emptyState ?? (
        <>
          {/* ✅ MOBILE — unchanged */}
          <div className="block md:hidden mt-3 bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
            <CardGrid
              data={filteredTasks}
              getCardId={(task) => task.id}
              compact={true}
              cardClassName="!p-2.5 hover:!border-[var(--color-primary)]/30 hover:shadow-md transition-all duration-200"
              containerClassName="px-2 pb-2"

              renderCardHeader={({ item }) => {
                const CategoryIcon = CATEGORY_ICONS[item.category] || Tag;
                const priorityColor = PRIORITY_COLORS[item.priority] || "bg-[var(--color-ink-subtle)]";
                // The avatar takes the task status colour; the corner dot is its priority.
                const status = statusOf(TASK_STATUS, item.status);
                return (
                  <div
                    className="flex items-center justify-between w-full cursor-pointer"
                    onClick={() => router.push(`/dashboard/tasks/${item.id}`)}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="relative flex-shrink-0">
                        <div
                          className={`w-8 h-8 rounded-ui border flex items-center justify-center ${AVATAR_TONE[status.tone]}`}
                          title={status.label}
                        >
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
                const isUnassigned = item.user_id === null;

                return (
                  <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        {assigneeName ? (
                          <>
                            <div className="w-5 h-5 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center text-3xs font-bold text-[var(--color-primary)] flex-shrink-0">
                              {getAssigneeInitials(item.user_id, users)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight">
                                {assigneeName}
                              </p>
                              <span className="text-3xs text-[var(--color-ink-muted)] font-medium">Assignee</span>
                            </div>
                          </>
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
                        <Calendar
                          size={10}
                          className="text-[var(--color-ink-subtle)] flex-shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold truncate leading-tight ${
                              dateInfo.isOverdue ? "text-[var(--color-danger-text)]" : "text-[var(--color-ink)]"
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

                      {isUnassigned ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onClaim(item.id);
                            }}
                            className="text-2xs font-semibold text-[var(--color-primary)] hover:underline flex items-center gap-1"
                          >
                            <UserIcon size={11} aria-hidden="true" />
                            Claim
                          </button>
                          <button
                            onClick={(e) => openAssignPicker(e, item.id)}
                            className="text-2xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline flex items-center gap-1"
                          >
                            <UserPlus size={11} aria-hidden="true" />
                            Assign
                          </button>
                        </div>
                      ) : item.status !== "completed" ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onStatusChange(item.id, "completed");
                          }}
                          className="text-2xs font-semibold text-[var(--color-success-text)] hover:underline flex items-center gap-1"
                        >
                          <CheckCircle2 size={11} aria-hidden="true" />
                          Complete
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              }}

              rowActions={getTaskActions}
            />
          </div>

          {/* ✅ DESKTOP — Task fixed 260, Description flex + line-clamp-2, Assigned To removed */}
          <div className="hidden md:block">
            <div className="rounded-b-ui overflow-hidden">
              <DataTable
                data={filteredTasks}
                columns={[
                  /* 1. Task — FIXED 260 — icon + title link (hover-↗) + category */
                  {
                    header: "Task",
                    accessorKey: "title",
                    meta: { width: 260 } as ColumnMeta,
                    cell: ({ row }) => {
                      const task = row.original;
                      const CategoryIcon = CATEGORY_ICONS[task.category] || Tag;
                      // The avatar takes the task status colour, the same as its Status pill.
                      const status = statusOf(TASK_STATUS, task.status);
                      return (
                        <div className="flex items-center gap-3 min-w-0 pr-4" data-task-row={task.id}>
                          <div
                            className={`w-9 h-9 rounded-ui border flex items-center justify-center flex-shrink-0 ${AVATAR_TONE[status.tone]}`}
                            title={status.label}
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
                  /* 2. Description — FLEX — wraps to max 2 lines */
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
                  /* 3. Priority — 130px */
                  {
                    header: "Priority",
                    accessorKey: "priority",
                    meta: { width: 130 } as ColumnMeta,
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
                  /* 4. Status — 140px — StatusBadge (lifecycle: pending / in_progress / …) */
                  {
                    header: "Status",
                    accessorKey: "status",
                    meta: { width: 140 } as ColumnMeta,
                    cell: ({ row }) => <StatusBadge look="label" {...statusOf(TASK_STATUS, row.original.status)} />,
                  },
                  /* 5. Due Date — 150px — colored date, tooltip explains overdue/due-soon */
                  {
                    header: "Due Date",
                    accessorKey: "due_date",
                    meta: { width: 150 } as ColumnMeta,
                    cell: ({ row }) => {
                      const state = getDueDateState(row.original.due_date, row.original.status === "completed");
                      return (
                        <span className={`text-sm whitespace-nowrap ${state.cls}`} title={state.tooltip}>
                          {state.text}
                        </span>
                      );
                    },
                  },
                ]}
                rowActions={getTaskActions}
                getRowId={(task) => task.id}
                loading={loading}
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredTasks.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                viewMode="desktop"
              />
            </div>
          </div>
        </>
      )}

      {/* ✅ Inline Assign Picker — portaled, fixed, never clipped */}
      {assignTaskId !== null && assignPos && (
        <OverlayPortal
          onClose={() => {
            setAssignTaskId(null);
            setAssignPos(null);
          }}
          lockScroll={false}
        >
          <>
            <OverlayBackdrop
              onDismiss={() => {
                setAssignTaskId(null);
                setAssignPos(null);
              }}
              zIndexClassName="z-[9998]"
            />
            <div
              data-assign-picker={assignTaskId}
              className="fixed z-[9999] w-64 bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-[var(--shadow-dropdown)] overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              style={{ top: assignPos.top, right: assignPos.right }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-2.5 border-b border-[var(--color-surface-border)]">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">Assign to</p>
              </div>
              <div className="py-1 max-h-64 overflow-y-auto">
                {users.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-[var(--color-ink-muted)]">
                    No team members found.
                  </div>
                ) : (
                  users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handlePickAssignee(assignTaskId, u.id)}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center text-2xs font-bold text-[var(--color-primary)] flex-shrink-0">
                        {u.full_name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .substring(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{u.full_name}</p>
                        <p className="text-2xs text-[var(--color-ink-muted)] truncate">{u.job_title || u.role}</p>
                      </div>
                      <Check
                        size={12}
                        className="opacity-0 text-[var(--color-primary)] flex-shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))
                )}
              </div>
            </div>
          </>
        </OverlayPortal>
      )}
    </div>
  );
}
