// src/components/ui/StatusBadge.tsx
// The one way to show a status anywhere in the app (plain labels: <Label>).
// Its look comes from ui/labelStyle, shared with <Label>.
// Same look as the fact chips on My Profile: soft brand colour, sentence case, calm weight.
//
//   <StatusBadge {...statusOf(BOOKING_STATUS, booking.status)} />
//   <StatusBadge tone="neutral" label="Starter" />
//   <StatusBadge look="label" tone="success" label="Available" />
import type { Icon } from "@phosphor-icons/react";
import type { StatusTone } from "@/lib/status";
import {
  LABEL_DOT,
  LABEL_ICON_WEIGHT,
  LABEL_PILL,
  LABEL_SIZE,
  LABEL_TEXT,
  LABEL_WEIGHT,
} from "@/components/ui/labelStyle";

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

const PILL = LABEL_PILL;
const TEXT = LABEL_TEXT;
const DOT = LABEL_DOT;
const SIZE = LABEL_SIZE;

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
      className={`inline-flex max-w-full items-center whitespace-nowrap ${LABEL_WEIGHT} ${shape} ${className}`}
      title={hint}
    >
      {BadgeIcon ? (
        <BadgeIcon size={s.icon} weight={LABEL_ICON_WEIGHT} className="shrink-0" aria-hidden="true" />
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
