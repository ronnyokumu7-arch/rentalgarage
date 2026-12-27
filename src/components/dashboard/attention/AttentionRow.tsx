// src/components/dashboard/attention/AttentionRow.tsx
// One item in Needs Attention, laid out like a Recent Activity card: what it is
// and how urgent (right), the headline (who or which car), a detail line, then
// the person with a quick Call where that helps. The whole card opens the record.
"use client";

import Link from "next/link";
import { CaretRight, Phone, User } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { LABEL_PILL } from "@/components/ui/labelStyle";
import { displayPhone } from "@/lib/phone";
import type { StatusTone } from "@/lib/status";
import PersonName from "@/components/ui/PersonName";

/** Text colour for the urgency on the right, per tone. */
const URGENCY_TEXT: Record<StatusTone, string> = {
  danger: "text-danger-text",
  warning: "text-warning-text",
  info: "text-info-text",
  success: "text-success-text",
  brand: "text-primary-text",
  neutral: "text-ink-muted",
};

export interface AttentionRowProps {
  href: string;
  tone: StatusTone;
  icon: Icon;
  /** What it is: "Late return", "Insurance expired". */
  title: string;
  /** How urgent, on the right: "2d 4h late", "in 3 days". */
  urgency: string;
  /** The main line: the client, the car or the amount. */
  headline: string;
  detail?: string | null;
  person?: { name?: string | null; phone?: string | null };
  /** Adds a Call button for this number. */
  callPhone?: string | null;
}

export default function AttentionRow({
  href,
  tone,
  icon: KindIcon,
  title,
  urgency,
  headline,
  detail,
  person,
  callPhone,
}: AttentionRowProps) {
  const phone = displayPhone(person?.phone);

  return (
    <div className="group relative flex gap-3 rounded-ui border border-surface-border bg-surface p-3 transition-colors hover:border-primary/40 hover:bg-surface-hover/40 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary/30">
      {/* The whole card opens the record; the Call button sits above it. */}
      <Link href={href} aria-label={`${title}: ${headline}`} className="absolute inset-0 rounded-ui focus:outline-none" />

      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-ui border ${LABEL_PILL[tone]}`}>
        <KindIcon size={16} aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-ink-muted">{title}</span>
          <span className={`shrink-0 font-sans text-2xs font-bold ${URGENCY_TEXT[tone]}`}>{urgency}</span>
        </div>
        <p className="mt-0.5 truncate text-sm font-bold text-ink-primary">{headline}</p>
        {detail && <p className="mt-0.5 truncate text-xs text-ink-muted">{detail}</p>}

        {(person?.name || phone) && (
          <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs">
            <User size={12} className="shrink-0 text-ink-subtle" aria-hidden="true" />
            {person?.name && <span className="truncate font-semibold text-ink-secondary"><PersonName name={person.name} /></span>}
            {phone && (
              <span className="shrink-0 text-ink-muted">
                {person?.name ? "· " : ""}
                {phone}
              </span>
            )}
          </p>
        )}
      </div>

      <div className="relative flex shrink-0 items-center gap-1.5 self-center">
        {callPhone && (
          <a
            href={`tel:${callPhone}`}
            aria-label={`Call ${person?.name ?? "the client"}`}
            title="Call"
            className="relative z-10 flex h-8 items-center gap-1 rounded-ui border border-surface-border bg-surface px-2 text-xs font-semibold text-ink-secondary transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <Phone size={13} weight="bold" aria-hidden="true" />
            Call
          </a>
        )}
        <CaretRight
          size={14}
          weight="bold"
          aria-hidden="true"
          className="text-ink-subtle transition-[color,translate] group-hover:translate-x-0.5 group-hover:text-primary"
        />
      </div>
    </div>
  );
}
