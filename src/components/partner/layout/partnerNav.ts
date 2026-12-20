// src/components/partner/layout/partnerNav.ts
// Partner portal navigation. Stage 3 adds Vehicles, Trips and Earnings here.
import { GearSix, SquaresFour } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";

export interface PartnerNavItem {
  href: string;
  label: string;
  icon: Icon;
}

export const PARTNER_NAV: PartnerNavItem[] = [
  { href: "/partner/dashboard", label: "Dashboard", icon: SquaresFour },
  { href: "/partner/settings", label: "Settings", icon: GearSix },
];

/** Active on the page itself and on its nested pages. */
export const isPartnerNavActive = (pathname: string | null, href: string) =>
  !!pathname && (pathname === href || pathname.startsWith(`${href}/`));
