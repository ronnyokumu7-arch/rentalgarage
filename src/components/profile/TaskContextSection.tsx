"use client";

import { Calendar, Tag, ArrowRight } from "@phosphor-icons/react/ssr";
import type { Task } from "@/lib/types";
import StatusBadge from "@/components/ui/StatusBadge";
import { TASK_PRIORITY, TASK_STATUS, statusOf } from "@/lib/status";

interface TaskContextSectionProps {
  task: Task;
}

export default function TaskContextSection({ task }: TaskContextSectionProps) {
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return { text: "No due date", isOverdue: false };
    const date = new Date(dateStr);
    const isOverdue = date < new Date();
    return {
      text: date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }),
      isOverdue,
    };
  };

  const dateInfo = formatDate(task.due_date);

  return (
    <div className="p-3.5 sm:p-5 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/20">
      {/* Context Header */}
      <div className="flex items-center gap-2 mb-2.5 sm:mb-3">
        <div className="w-1 h-3.5 sm:h-4 rounded-full bg-[var(--color-primary)] shrink-0" />
        <h3 className="text-3xs sm:text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-widest">
          Task Context
        </h3>
      </div>

      {/* Task Identity */}
      <div className="space-y-2.5 sm:space-y-3">
        <div>
          <p className="text-xs sm:text-sm font-bold text-[var(--color-ink)] leading-snug">{task.title}</p>
          {task.description && (
            <p className="text-xs sm:text-xs text-[var(--color-ink-muted)] mt-1 sm:mt-1.5 leading-relaxed line-clamp-3 sm:line-clamp-2">
              {task.description}
            </p>
          )}
        </div>

        {/* Meta Badges Wrapper */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2.5 sm:pt-3 border-t border-[var(--color-surface-border)]/50">
          {/* Priority Badge */}
          {task.priority && <StatusBadge {...statusOf(TASK_PRIORITY, task.priority)} size="sm" className="shrink-0" />}

          {/* Status Badge */}
          {task.status && <StatusBadge {...statusOf(TASK_STATUS, task.status)} size="sm" className="shrink-0" />}

          {/* Category Tag */}
          {task.category && (
            <StatusBadge
              label={task.category.charAt(0).toUpperCase() + task.category.slice(1)}
              icon={Tag}
              size="sm"
              className="shrink-0"
            />
          )}

          {/* Due Date */}
          <StatusBadge
            label={dateInfo.isOverdue ? `${dateInfo.text} · Overdue` : dateInfo.text}
            tone={dateInfo.isOverdue ? "danger" : "neutral"}
            icon={Calendar}
            size="sm"
            className="shrink-0"
          />

          {/* Target Reference Link */}
          {task.target_type && task.target_id && (
            <a
              href={`/dashboard/${task.target_type}s/${task.target_id}`}
              className="w-full sm:w-auto sm:ml-auto pt-1 sm:pt-0 inline-flex items-center justify-end sm:justify-start gap-1 text-2xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary)]/80 transition-colors group shrink-0"
            >
              View {task.target_type}{" "}
              <ArrowRight
                size={10}
                className="group-hover:translate-x-0.5 transition-transform shrink-0"
                aria-hidden="true"
              />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
