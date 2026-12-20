// src/components/partner/layout/PartnerMobileHeader.tsx
import { List } from "@phosphor-icons/react";

export default function PartnerMobileHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="md:hidden flex items-center justify-between p-4 bg-surface border-b border-surface-border">
      <button
        type="button"
        onClick={onOpenMenu}
        className="p-2 rounded-lg hover:bg-surface-hover text-ink-primary"
        aria-label="Open menu"
      >
        <List size={24} weight="bold" />
      </button>
      <span className="font-display font-bold text-lg text-ink-primary tracking-tight">Partner Portal</span>
      <div className="w-10" aria-hidden="true" />
    </header>
  );
}
