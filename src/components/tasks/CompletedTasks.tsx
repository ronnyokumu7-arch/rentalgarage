// src/app/dashboard/tasks/CompletedTasks.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  Tag,
  CheckCircle as CheckCircle2,
  ArrowCounterClockwise as RotateCcw,
  Eye,
  Clock,
  Users,
  UserMinus as UserX,
  Wrench,
  Buildings as Building2,
  Briefcase,
  CurrencyDollar as DollarSign,
  Shield,
  Car,
  CaretRight,
  ArrowSquareOut as ExternalLink,
} from "@phosphor-icons/react/ssr";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import { getDueDateState } from "@/components/tasks/dueDateState";
import type { Task, User } from "@/lib/types";
import type { TimeFilter } from "@/hooks/tasks/useTasksList";
import { AVATAR_TONE, TASK_STATUS } from "@/lib/status";

interface CompletedTasksTabProps {
  tasks: Task[];
  users: User[];
  loading: boolean;
  metrics: { completedToday: number; completedThisWeek: number; completedThisMonth: number };
  search: string;
  setSearch: (val: string) => void;
  timeFilter: TimeFilter;
  setTimeFilter: (val: TimeFilter) => void;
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

const TIME_OPTIONS: { id: TimeFilter; label: string }[] = [
  { id: "", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
];

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-[var(--color-danger)]",
  high: "bg-[var(--color-warning)]",
  medium: "bg-[var(--status-active)]",
  low: "bg-[var(--color-ink-subtle)]",
};

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return "No date";
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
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

export default function CompletedTasksTab({
  tasks,
  users,
  loading,
  metrics,
  search,
  setSearch,
  timeFilter,
  setTimeFilter,
  selectedUserId,
  setSelectedUserId,
  currentPage,
  setCurrentPage,
  pageSize,
  totalPages,
  filteredTasks,
  openDropdownId: _openDropdownId,
  dropdownPos: _dropdownPos,
  onToggleDropdown: _onToggleDropdown,
  onReopen,
}: CompletedTasksTabProps) {
  const router = useRouter();
  const totalCompleted = tasks.length;

  const toolbarMetrics: ToolbarMetric[] = [
    { label: "All", value: totalCompleted },
    { label: "Today", value: metrics.completedToday, className: "text-[var(--color-success-text)]" },
    { label: "This Week", value: metrics.completedThisWeek, className: "text-[var(--status-active)]" },
  ];

  const timeOptions = TIME_OPTIONS.filter((opt) => opt.id !== "").map((opt) => ({ label: opt.label, value: opt.id }));

  const getTaskActions = (task: Task): RowAction<Task>[] => [
    { label: "Reopen Task", icon: RotateCcw, variant: "primary", onClick: () => onReopen(task.id) },
    {
      label: "View Details",
      icon: Eye,
      variant: "default",
      separator: true,
      onClick: () => router.push(`/dashboard/tasks/${task.id}`),
    },
  ];

  if (loading) {
    return (
      <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
        <Clock className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading tasks...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] animate-in fade-in duration-300">
      <ListToolbar
        metrics={toolbarMetrics}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search completed..."
        filterId="completed-time"
        filterLabel="Time"
        filterValue={timeFilter || null}
        onFilterChange={(value) => setTimeFilter((value || "") as TimeFilter)}
        filterOptions={timeOptions}
        filterIcon={Clock}
        extraActions={
          <FilterDropdown
            filterId="completed-user"
            label="User"
            options={users.map((user) => ({ label: user.full_name, value: user.id.toString() }))}
            value={selectedUserId || null}
            onChange={(value: string | null) => setSelectedUserId(value || "")}
            icon={Users}
          />
        }
      />

      <>
        <div className="block md:hidden">
          <CardGrid
            data={filteredTasks}
            getCardId={(task) => task.id}
            compact={true}
            cardClassName="!p-2.5 hover:!border-[var(--color-primary)]/30 hover:shadow-md transition-all duration-200"
            containerClassName="px-2 pb-2"

            renderCardHeader={({ item }) => {
              const CategoryIcon = CATEGORY_ICONS[item.category] || Tag;
              return (
                <div
                  className="flex items-center justify-between w-full cursor-pointer"
                  onClick={() => router.push(`/dashboard/tasks/${item.id}`)}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-8 h-8 rounded-ui border flex items-center justify-center ${AVATAR_TONE[TASK_STATUS.completed.tone]}`}
                        title={TASK_STATUS.completed.label}
                      >
                        <CategoryIcon size={14} aria-hidden="true" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--color-ink)] truncate line-through decoration-[var(--color-ink-subtle)]/50">
                          {item.title}
                        </span>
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
              return (
                <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {assigneeName ? (
                        <>
                          <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-3xs font-bold text-emerald-600 dark:text-emerald-400 flex-shrink-0">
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
                      <CheckCircle2 size={10} className="text-emerald-500 flex-shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--color-ink)] truncate leading-tight">
                          {formatDate(item.completed_at)}
                        </p>
                        <span className="text-3xs text-[var(--color-ink-muted)] font-medium">Completed</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-1.5 pt-1.5 border-t border-[var(--color-surface-border)]/50 flex items-center justify-end">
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
              data={filteredTasks}
              columns={[
                /* 1. Task — flex */
                {
                  header: "Task",
                  accessorKey: "title",
                  meta: { flex: true, minWidth: 220 } as ColumnMeta,
                  cell: ({ row }) => {
                    const task = row.original;
                    const CategoryIcon = CATEGORY_ICONS[task.category] || Tag;
                    return (
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-ui border flex items-center justify-center flex-shrink-0 ${AVATAR_TONE[TASK_STATUS.completed.tone]}`}
                          title={TASK_STATUS.completed.label}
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
                            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink)] truncate line-through decoration-[var(--color-ink-subtle)]/50 hover:text-[var(--color-primary)] transition-colors text-left"
                          >
                            <span className="truncate">{task.title}</span>
                            <ExternalLink
                              size={12}
                              className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 no-underline"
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
                /* 2. Description — 260px — NEW */
                {
                  header: "Description",
                  accessorKey: "description",
                  meta: { width: 260 } as ColumnMeta,
                  cell: ({ row }) => {
                    const desc = row.original.description;
                    return desc ? (
                      <span className="text-sm text-[var(--color-ink-muted)] truncate block" title={desc}>
                        {desc}
                      </span>
                    ) : (
                      <span className="text-sm text-[var(--color-ink-subtle)]">—</span>
                    );
                  },
                },
                /* 3. Assigned To — 200px */
                {
                  header: "Assigned To",
                  accessorKey: "user_id",
                  meta: { width: 200 } as ColumnMeta,
                  cell: ({ row }) => {
                    const task = row.original;
                    const assigneeName = getAssigneeName(task.user_id, users);
                    return assigneeName ? (
                      <div className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                        <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center text-2xs font-bold text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                          {getAssigneeInitials(task.user_id, users)}
                        </div>
                        <span className="font-medium truncate">{assigneeName}</span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                        <UserX size={12} weight="bold" aria-hidden="true" />
                        Unassigned
                      </span>
                    );
                  },
                },
                /* 4. Priority — 130px */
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
                /* 5. Due Date — 150px — colored date, tooltip (isCompleted → muted, no urgency) */
                {
                  header: "Due Date",
                  accessorKey: "due_date",
                  meta: { width: 150 } as ColumnMeta,
                  cell: ({ row }) => {
                    const state = getDueDateState(row.original.due_date, true);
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
    </div>
  );
}
