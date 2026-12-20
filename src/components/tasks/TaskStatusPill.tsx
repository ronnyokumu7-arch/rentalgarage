// src/components/tasks/TaskStatusPill.tsx
"use client";

import {
  Clock,
  CircleNotch,
  Eye,
  Prohibit as Ban,
  CheckCircle as CheckCircle2,
  UserMinus as UserX,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { TaskStatus } from "@/lib/types";

const statusIcons: Record<TaskStatus, Icon> = {
  unassigned: UserX,
  pending: Clock,
  in_progress: CircleNotch,
  in_review: Eye,
  blocked: Ban,
  completed: CheckCircle2,
};

const statusLabels: Record<TaskStatus, string> = {
  unassigned: "Unassigned",
  pending: "Pending",
  in_progress: "In Progress",
  in_review: "In Review",
  blocked: "Blocked",
  completed: "Completed",
};

// ✅ Text color only — no bg, no border, no pill chrome
const statusTextColors: Record<TaskStatus, string> = {
  unassigned: "text-[var(--color-ink-muted)]",
  pending: "text-amber-600 dark:text-amber-400",
  in_progress: "text-blue-600 dark:text-blue-400",
  in_review: "text-purple-600 dark:text-purple-400",
  blocked: "text-rose-600 dark:text-rose-400",
  completed: "text-emerald-600 dark:text-emerald-400",
};

export default function TaskStatusPill({ status }: { status: TaskStatus }) {
  const Icon = statusIcons[status] || Clock;
  const color = statusTextColors[status] || statusTextColors.pending;
  const label = statusLabels[status] || status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide ${color}`}>
      <Icon size={12} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}
