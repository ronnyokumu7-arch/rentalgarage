// src/components/partner/layout/PartnerShell.tsx
// Assembles the signed-in partner portal: sidebar, mobile header, content.
"use client";

import { useState, type ReactNode } from "react";
import PartnerSidebar from "@/components/partner/layout/PartnerSidebar";
import PartnerMobileHeader from "@/components/partner/layout/PartnerMobileHeader";
import PartnerContentGate from "@/components/partner/layout/PartnerContentGate";
import { useLiveQueries } from "@/hooks/useLiveQueries";

export default function PartnerShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Everything in the portal (agency answers, new trips, earnings) shows up without a refresh.
  useLiveQueries(["partner-portal"]);

  return (
    // The page itself scrolls (like the agency dashboard); the sidebar stays put.
    <div className="flex min-h-screen bg-bg">
      <PartnerSidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <PartnerMobileHeader onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 p-4 md:p-8">
          <PartnerContentGate>{children}</PartnerContentGate>
        </main>
      </div>
    </div>
  );
}
