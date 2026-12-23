// src/components/ui/StatusBadge.tsx
// The one way to show a status or a short label anywhere in the app.
// Same look as the fact chips on My Profile: soft brand colour, sentence case, calm weight.
//
//   <StatusBadge {...statusOf(BOOKING_STATUS, booking.status)} />
//   <StatusBadge tone="neutral" label="Starter" />
//   <StatusBadge look="label" tone="success" label="Available" />
import type { Icon } from "@phosphor-icons/react";
import type { StatusTone } from "@/lib/status";

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  /** Shown before the label. Without one, a small dot is shown (unless dot is false). */
  icon?: Icon;
  /** Show the dot when there is no icon. Default true. */
  dot?: boolean;
  /** A soft ring around the dot, for live states such as "On trip". */
  pulse?: boolean;
  /** "pill": soft fill and border. "label": no fill, for places that don't need a pill. */
  look?: "pill" | "label";
  size?: "sm" | "md";
  /** Tooltip, e.g. what the status means. */
  hint?: string;
  className?: string;
}

const PILL: Record<StatusTone, string> = {
  success: "border-success-border bg-success-bg text-success-text",
  brand: "border-primary/20 bg-primary-subtle text-primary-text",
  warning: "border-warning-border bg-warning-bg text-warning-text",
  danger: "border-danger-border bg-danger-bg text-danger-text",
  info: "border-info-border bg-info-bg text-info-text",
  neutral: "border-surface-border bg-surface-sunken text-ink-secondary",
};

const TEXT: Record<StatusTone, string> = {
  success: "text-success-text",
  brand: "text-primary-text",
  warning: "text-warning-text",
  danger: "text-danger-text",
  info: "text-info-text",
  neutral: "text-ink-muted",
};

const DOT: Record<StatusTone, string> = {
  success: "bg-success",
  brand: "bg-primary",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-ink-subtle",
};

const SIZE = {
  sm: { text: "gap-1 text-2xs leading-none", pad: "px-2 py-0.5", icon: 12, dot: "size-1.5" },
  md: { text: "gap-1.5 text-xs", pad: "px-3 py-1", icon: 14, dot: "size-2" },
} as const;

export default function StatusBadge({
  label,
  tone = "neutral",
  icon: BadgeIcon,
  dot = true,
  pulse = false,
  look = "pill",
  size = "md",
  hint,
  className = "",
}: StatusBadgeProps) {
  const s = SIZE[size];
  const shape = look === "pill" ? `rounded-full border ${PILL[tone]} ${s.pad} ${s.text}` : `${TEXT[tone]} ${s.text}`;

  return (
    <span
      className={`inline-flex max-w-full items-center whitespace-nowrap font-medium ${shape} ${className}`}
      title={hint}
    >
      {BadgeIcon ? (
        <BadgeIcon size={s.icon} weight="bold" className="shrink-0" aria-hidden="true" />
      ) : (
        dot && (
          <span className={`relative inline-flex shrink-0 ${s.dot}`} aria-hidden="true">
            {pulse && <span className={`absolute inset-0 animate-ping rounded-full opacity-60 ${DOT[tone]}`} />}
            <span className={`relative inline-flex rounded-full ${s.dot} ${DOT[tone]}`} />
          </span>
        )
      )}
      <span className="truncate">{label}</span>
    </span>
  );
}
