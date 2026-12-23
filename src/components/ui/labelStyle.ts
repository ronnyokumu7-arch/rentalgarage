// src/components/ui/labelStyle.ts
// The one look for short inline text: statuses (<StatusBadge>) and plain labels (<Label>).
// Change a size, weight or colour here and both follow, so they can never drift apart.
//
// Rules: sentence case (never ALL CAPS), medium weight, a bold icon sized to the text,
// and colour only from the six tones, which mean the same thing everywhere (see lib/status).
import type { StatusTone } from "@/lib/status";

export type LabelSize = "sm" | "md";

/** Text size, gap, icon size and dot size for each size. */
export const LABEL_SIZE = {
  sm: { text: "gap-1 text-2xs leading-none", pad: "px-2 py-0.5", icon: 12, dot: "size-1.5" },
  md: { text: "gap-1.5 text-xs", pad: "px-3 py-1", icon: 14, dot: "size-2" },
} as const;

export const LABEL_WEIGHT = "font-medium";
export const LABEL_ICON_WEIGHT = "bold" as const;

/** Text colour per tone (no fill). */
export const LABEL_TEXT: Record<StatusTone, string> = {
  success: "text-success-text",
  brand: "text-primary-text",
  warning: "text-warning-text",
  danger: "text-danger-text",
  info: "text-info-text",
  neutral: "text-ink-muted",
};

/** Soft fill and border per tone, for the pill look. */
export const LABEL_PILL: Record<StatusTone, string> = {
  success: "border-success-border bg-success-bg text-success-text",
  brand: "border-primary/20 bg-primary-subtle text-primary-text",
  warning: "border-warning-border bg-warning-bg text-warning-text",
  danger: "border-danger-border bg-danger-bg text-danger-text",
  info: "border-info-border bg-info-bg text-info-text",
  neutral: "border-surface-border bg-surface-sunken text-ink-secondary",
};

/** Dot colour per tone. */
export const LABEL_DOT: Record<StatusTone, string> = {
  success: "bg-success",
  brand: "bg-primary",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-ink-subtle",
};
