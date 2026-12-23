// src/components/partner/shared/PortalSection.tsx
// A titled block on a portal page, with an optional link on the right.
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

interface Props {
  title: string;
  description?: string;
  link?: { href: string; label: string };
  action?: ReactNode;
  children: ReactNode;
}

export default function PortalSection({ title, description, link, action, children }: Props) {
  return (
    <section className="min-w-0 space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
        </div>
        {action}
        {link && (
          <Link
            href={link.href}
            className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:text-primary-hover transition-colors"
          >
            {link.label}
            <ArrowRight
              size={14}
              weight="bold"
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
