// src/components/partner/layout/PartnerShell.tsx
// Assembles the signed-in partner portal: sidebar, mobile header, content.
"use client";

import { useState, type ReactNode } from "react";
import PartnerSidebar from "@/components/partner/layout/PartnerSidebar";
import PartnerMobileHeader from "@/components/partner/layout/PartnerMobileHeader";
import PartnerContentGate from "@/components/partner/layout/PartnerContentGate";
import LiveSync from "@/components/live/LiveSync";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";

export default function PartnerShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { partner } = usePartnerAuth();

  return (
    // The page itself scrolls (like the agency dashboard); the sidebar stays put.
    <div className="flex min-h-screen bg-[var(--color-shell,var(--color-bg))]">
      {/* Everything in the portal (agency answers, new trips, earnings) shows up without a refresh. */}
      <LiveSync audience="partner" sessionKey={partner?.id ?? null} />
      <PartnerSidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      {/* partner-canvas: the Premium theme's glow panel (globals.css). */}
      <div className="partner-canvas flex-1 flex flex-col min-w-0">
        <PartnerMobileHeader onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 p-4 md:p-8">
          <PartnerContentGate>{children}</PartnerContentGate>
        </main>
      </div>
    </div>
  );
}
