// src/components/partner/layout/PartnerSidebar.tsx
"use client";

import { X } from "@phosphor-icons/react";
import OverlayBackdrop from "@/components/ui/OverlayBackdrop";
import PartnerBrand from "@/components/partner/layout/PartnerBrand";
import PartnerNavLinks from "@/components/partner/layout/PartnerNavLinks";
import PartnerAccountFooter from "@/components/partner/layout/PartnerAccountFooter";

export default function PartnerSidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <>
      {isOpen && <OverlayBackdrop onDismiss={onClose} zIndexClassName="z-40 md:hidden" hiddenFromAssistiveTech />}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-[var(--color-rail,var(--color-surface))] border-r border-surface-border transform transition-transform duration-300 ease-in-out md:translate-x-0 md:sticky md:top-0 md:h-screen md:shrink-0 md:z-auto ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-6 border-b border-surface-border">
            <PartnerBrand />
            <button
              type="button"
              onClick={onClose}
              className="md:hidden p-1 rounded-ui hover:bg-surface-hover text-ink-muted"
              aria-label="Close menu"
            >
              <X size={20} weight="bold" />
            </button>
          </div>
          <PartnerNavLinks onNavigate={onClose} />
          <PartnerAccountFooter />
        </div>
      </aside>
    </>
  );
}
