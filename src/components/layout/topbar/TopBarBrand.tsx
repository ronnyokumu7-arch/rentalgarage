// src/components/layout/topbar/TopBarBrand.tsx
// The logo at the left of the app's top bar: the RentalGarage logo, or on an agency's own
// address (app.royride.com) that agency's text logo (BrandArt picks).
"use client";

import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import BrandArt from "@/components/brand/BrandArt";
import { useSiteBrand } from "@/context/site-brand";
import { getHomePathForRole } from "@/lib/auth-routing";

export default function TopBarBrand() {
  const { user } = useAuth();
  const { name } = useSiteBrand();

  return (
    <Link
      href={getHomePathForRole(user?.role)}
      aria-label={`${name}, home`}
      className="flex flex-col justify-center flex-shrink-0 min-w-0"
    >
      <BrandArt kind="wordmark" className="h-6 sm:h-7" priority />
    </Link>
  );
}
