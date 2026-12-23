// src/components/partner/shared/PortalPageHeader.tsx
// Title block for portal pages after the overview.
import type { ReactNode } from "react";

export default function PortalPageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold text-ink-primary sm:text-3xl">{title}</h1>
        <p className="text-sm text-ink-muted">{description}</p>
      </div>
      {children}
    </header>
  );
}
