// src/app/partner/layout.tsx
// Partner portal root: its own session provider, separate from staff and clients.
"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PartnerAuthProvider } from "@/context/PartnerAuthProvider";
import PartnerShell from "@/components/partner/layout/PartnerShell";
import { isPartnerPublicPath } from "@/lib/partner/routes";

export default function PartnerLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isPublic = isPartnerPublicPath(pathname);

  return (
    <PartnerAuthProvider>{isPublic ? children : <PartnerShell>{children}</PartnerShell>}</PartnerAuthProvider>
  );
}
