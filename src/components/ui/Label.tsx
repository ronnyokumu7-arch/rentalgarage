// src/components/ui/Label.tsx
// A short inline label that is not a status: "Waiting", "Not provided", a legend key,
// a small fact with an icon. Same text size, weight, case and icon as <StatusBadge>
// (both read ui/labelStyle), so labels and statuses always look like one family.
//
//   <Label icon={Phone}>+254 711 000 001</Label>
//   <Label tone="warning" icon={Clock}>Due today</Label>
//   <Label dot tone="success">Active</Label>      // legend key
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { StatusTone } from "@/lib/status";
import {
  LABEL_DOT,
  LABEL_ICON_WEIGHT,
  LABEL_SIZE,
  LABEL_TEXT,
  LABEL_WEIGHT,
  type LabelSize,
} from "@/components/ui/labelStyle";

interface LabelProps {
  children: ReactNode;
  tone?: StatusTone;
  icon?: Icon;
  /** A small tone-coloured dot before the text (legends), when there is no icon. */
  dot?: boolean;
  size?: LabelSize;
  /** Tooltip. */
  hint?: string;
  className?: string;
}

export default function Label({
  children,
  tone = "neutral",
  icon: LabelIcon,
  dot = false,
  size = "md",
  hint,
  className = "",
}: LabelProps) {
  const s = LABEL_SIZE[size];
  return (
    <span
      className={`inline-flex max-w-full items-center whitespace-nowrap ${LABEL_WEIGHT} ${LABEL_TEXT[tone]} ${s.text} ${className}`}
      title={hint}
    >
      {LabelIcon ? (
        <LabelIcon size={s.icon} weight={LABEL_ICON_WEIGHT} className="shrink-0" aria-hidden="true" />
      ) : (
        dot && <span className={`inline-flex shrink-0 rounded-full ${s.dot} ${LABEL_DOT[tone]}`} aria-hidden="true" />
      )}
      <span className="truncate">{children}</span>
    </span>
  );
}
