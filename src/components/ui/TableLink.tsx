// src/components/ui/TableLink.tsx
// Linked text inside a table cell. One rule set for every table:
//   • Only the text is clickable and only the text reacts to hover; empty space in the cell belongs to the row.
//   • "record" links (open a profile/record): semibold, turn brand on hover, a small arrow slides in.
//   • "contact" links (email, phone): regular weight, muted, a leading icon, turn brand on hover, no arrow.
// With `href` it is a real link (Ctrl/Cmd-click opens a new tab, right-click gives the browser's link menu
// instead of the row's actions menu). With `onClick` it is a button (e.g. a task opening in a window).
"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";

type TableLinkProps = {
  children: ReactNode;
  title?: string;
  /** Extra text styling for the label, e.g. "font-mono" for references or "line-through" for done items. */
  className?: string;
  /** Small icon before the text (contact links always pass one). */
  leading?: ReactNode;
  variant?: "record" | "contact";
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

const BASE =
  "group/link inline-flex w-fit max-w-full min-w-0 self-start items-center gap-1 align-middle rounded-ui text-left cursor-pointer transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30";

const VARIANT = {
  record: "text-sm font-semibold text-ink-primary",
  contact: "gap-1.5 text-sm font-normal text-ink-secondary",
};

const stop = (e: MouseEvent) => e.stopPropagation();

export default function TableLink({
  href,
  onClick,
  children,
  title,
  className = "",
  leading,
  variant = "record",
}: TableLinkProps) {
  const content = (
    <>
      {leading}
      <span className={`truncate ${className}`}>{children}</span>
      {variant === "record" && (
        <ArrowUpRight
          size={12}
          weight="bold"
          className="flex-shrink-0 opacity-0 -translate-x-0.5 translate-y-0.5 transition-[opacity,translate] duration-150 group-hover/link:opacity-100 group-hover/link:translate-x-0 group-hover/link:translate-y-0 group-focus-visible/link:opacity-100 group-focus-visible/link:translate-x-0 group-focus-visible/link:translate-y-0 motion-reduce:transition-none"
          aria-hidden="true"
        />
      )}
    </>
  );
  const cls = `${BASE} ${VARIANT[variant]}`;

  if (href !== undefined) {
    // Contact links (mailto:/tel:) are plain anchors; app pages use Next's Link.
    if (/^(mailto|tel|https?):/.test(href)) {
      return (
        <a href={href} title={title} onClick={stop} onContextMenu={stop} className={cls}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} title={title} onClick={stop} onContextMenu={stop} className={cls}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={cls}
    >
      {content}
    </button>
  );
}
