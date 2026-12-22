// src/components/partner/shared/PortalCard.tsx
// The portal's standard card: icon, title, one-line purpose, then content.
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

interface Props {
  icon: Icon;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Optional control at the top right of the header, e.g. an edit button. */
  action?: ReactNode;
}

export default function PortalCard({ icon: CardIcon, title, description, children, footer, action }: Props) {
  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-surface-border bg-surface shadow-card">
      <div className="flex items-start gap-4 p-6 pb-0 sm:p-8 sm:pb-0">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
          <CardIcon size={20} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-ink-primary">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-6 sm:p-8">{children}</div>
      {footer && <div className="border-t border-surface-border bg-surface-hover px-6 py-4 sm:px-8">{footer}</div>}
    </section>
  );
}
