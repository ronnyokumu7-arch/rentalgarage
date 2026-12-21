// src/components/partner/layout/PartnerMobileHeader.tsx
import { List } from "@phosphor-icons/react";
import ThemeToggle from "@/components/layout/ThemeToggle";

export default function PartnerMobileHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="md:hidden sticky top-0 z-30 flex items-center justify-between p-4 bg-surface border-b border-surface-border">
      <button
        type="button"
        onClick={onOpenMenu}
        className="p-2 rounded-lg hover:bg-surface-hover text-ink-primary"
        aria-label="Open menu"
      >
        <List size={24} weight="bold" />
      </button>
      <span className="font-display font-bold text-lg text-ink-primary tracking-tight">Partner Portal</span>
      <ThemeToggle />
    </header>
  );
}
