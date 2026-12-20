// src/components/partner/layout/PartnerShell.tsx
// Assembles the signed-in partner portal: sidebar, mobile header, content.
"use client";

import { useState, type ReactNode } from "react";
import PartnerSidebar from "@/components/partner/layout/PartnerSidebar";
import PartnerMobileHeader from "@/components/partner/layout/PartnerMobileHeader";
import PartnerContentGate from "@/components/partner/layout/PartnerContentGate";

export default function PartnerShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      <PartnerSidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <PartnerMobileHeader onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
          <PartnerContentGate>{children}</PartnerContentGate>
        </main>
      </div>
    </div>
  );
}
