"use client";

import { Calendar, Tag } from "@phosphor-icons/react/ssr";
import type { Task } from "@/lib/types";
import StatusBadge from "@/components/ui/StatusBadge";
import { TASK_PRIORITY, TASK_STATUS, statusOf } from "@/lib/status";

interface TaskContextBarProps {
  task: Task;
}

export default function TaskContextBar({ task }: TaskContextBarProps) {
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return { text: "No due date", isOverdue: false };
    const date = new Date(dateStr);
    const isOverdue = date < new Date();
    return {
      text: date.toLocaleDateString("en-US", { day: "numeric", month: "short" }),
      isOverdue,
    };
  };

  const dateInfo = formatDate(task.due_date);

  const truncateDescription = (text: string, wordLimit: number = 20): string => {
    const words = text.split(/\s+/);
    if (words.length <= wordLimit) return text;
    return words.slice(0, wordLimit).join(" ") + "...";
  };

  const truncatedDesc = task.description ? truncateDescription(task.description, 20) : "";

  return (
    // ✅ MOBILE: Tighter padding (px-3 py-3), desktop restores to px-6 py-4
    <div className="px-3 py-3 sm:px-6 sm:py-4 bg-[var(--color-surface-hover)]/30 border-b border-[var(--color-surface-border)]">
      {/* Badges Row - wraps on mobile if needed */}
      <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mb-1.5">
        {task.priority && <StatusBadge {...statusOf(TASK_PRIORITY, task.priority)} size="sm" className="shrink-0" />}
        {task.status && <StatusBadge {...statusOf(TASK_STATUS, task.status)} size="sm" className="shrink-0" />}
      </div>

      {/* Title - separate row for mobile clarity */}
      <h3 className="text-sm font-bold text-[var(--color-ink)] leading-tight mb-2">{task.title}</h3>

      {/* Description */}
      {truncatedDesc && (
        <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed mb-3 line-clamp-2">{truncatedDesc}</p>
      )}

      {/* Meta Info: Category + Due Date */}
      <div className="flex flex-wrap items-center gap-3 text-2xs font-bold uppercase tracking-wider">
        {task.category && (
          <span className="flex items-center gap-1.5 text-[var(--color-ink-subtle)]">
            <Tag size={10} aria-hidden="true" />
            <span className="capitalize">{task.category}</span>
          </span>
        )}

        <span
          className={`flex items-center gap-1.5 ${
            dateInfo.isOverdue ? "text-danger-text" : "text-[var(--color-ink-subtle)]"
          }`}
        >
          <Calendar size={10} aria-hidden="true" />
          {dateInfo.text}
          {dateInfo.isOverdue && (
            <StatusBadge label="Overdue" tone="danger" size="sm" className="ml-1 normal-case tracking-normal" />
          )}
        </span>
      </div>
    </div>
  );
}
