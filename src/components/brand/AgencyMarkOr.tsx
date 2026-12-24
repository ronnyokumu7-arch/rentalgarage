// src/components/brand/AgencyMarkOr.tsx
// On an agency's own address (e.g. app.royride.com): that agency's mark.
// Anywhere else: whatever was passed in (e.g. a sign-in card's icon).
"use client";

import type { ReactNode } from "react";
import SiteMark from "@/components/brand/SiteMark";
import { useSiteBrand } from "@/context/site-brand";
import { isPlatformSite } from "@/lib/site-brand";

export default function AgencyMarkOr({ children }: { children: ReactNode }) {
  const site = useSiteBrand();
  if (isPlatformSite(site)) return <>{children}</>;
  return (
    <div className="mb-4 flex justify-center">
      <SiteMark size="lg" squareOnly />
    </div>
  );
}
