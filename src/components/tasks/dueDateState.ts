// src/components/tasks/dueDateState.ts

export type DueDateState = {
  text: string;
  cls: string;
  tooltip: string;
};

/**
 * Classify a task due date:
 *   - overdue       → rose, tooltip "Overdue by N days"
 *   - due today     → amber, tooltip "Due today"
 *   - due soon ≤3d  → amber, tooltip "Due in N days"
 *   - otherwise     → muted, tooltip "Due <date>"
 *   - completed     → muted, tooltip "Due <date>" (no urgency coloring)
 *   - missing       → "—", no tooltip
 */
export function getDueDateState(
  dueISO: string | null | undefined,
  isCompleted = false
): DueDateState {
  if (!dueISO) {
    return { text: "—", cls: "text-[var(--color-ink-subtle)]", tooltip: "No due date" };
  }
  const due = new Date(dueISO);
  if (isNaN(due.getTime())) {
    return { text: "—", cls: "text-[var(--color-ink-subtle)]", tooltip: "No due date" };
  }

  const nice = due.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  if (isCompleted) {
    return { text: nice, cls: "text-[var(--color-ink-muted)]", tooltip: `Due ${nice}` };
  }

  const now = new Date();
  const days = Math.ceil((due.getTime() - now.getTime()) / 86_400_000);

  if (days < 0) {
    const overdueDays = Math.abs(days);
    return {
      text: nice,
      cls: "text-rose-600 dark:text-rose-400 font-semibold",
      tooltip: overdueDays === 1 ? "Overdue by 1 day" : `Overdue by ${overdueDays} days`,
    };
  }
  if (days === 0) {
    return {
      text: nice,
      cls: "text-amber-600 dark:text-amber-400 font-semibold",
      tooltip: "Due today",
    };
  }
  if (days <= 3) {
    return {
      text: nice,
      cls: "text-amber-600 dark:text-amber-400 font-semibold",
      tooltip: days === 1 ? "Due in 1 day" : `Due in ${days} days`,
    };
  }
  return { text: nice, cls: "text-[var(--color-ink-muted)]", tooltip: `Due ${nice}` };
}
