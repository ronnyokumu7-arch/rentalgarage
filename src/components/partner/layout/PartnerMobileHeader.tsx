// src/components/partner/layout/PartnerMobileHeader.tsx
"use client";

import { List } from "@phosphor-icons/react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import BrandArt from "@/components/brand/BrandArt";
import { useSiteBrand } from "@/context/site-brand";
import { hasWordmark } from "@/lib/site-brand";

export default function PartnerMobileHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const site = useSiteBrand();
  return (
    <header className="md:hidden sticky top-0 z-30 flex items-center justify-between p-4 bg-[var(--color-partner-header,var(--color-surface))] backdrop-blur-md border-b border-surface-border">
      <button
        type="button"
        onClick={onOpenMenu}
        className="p-2 rounded-ui hover:bg-surface-hover text-ink-primary"
        aria-label="Open menu"
      >
        <List size={24} weight="bold" />
      </button>
      {hasWordmark(site) ? (
        <span className="flex flex-col items-center gap-0.5">
          <BrandArt kind="wordmark" className="h-5" priority />
          <span className="text-2xs font-semibold uppercase tracking-wider text-primary leading-none">Partner</span>
        </span>
      ) : (
        <span className="font-display font-bold text-lg text-ink-primary tracking-tight">Partner Portal</span>
      )}
      <ThemeToggle />
    </header>
  );
}
