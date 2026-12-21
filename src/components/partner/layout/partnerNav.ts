// src/components/partner/layout/partnerNav.ts
// Partner portal navigation.
import { CarProfile, GearSix, MapTrifold, Signature, SquaresFour, Wallet } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";

export interface PartnerNavItem {
  href: string;
  label: string;
  icon: Icon;
}

export const PARTNER_NAV: PartnerNavItem[] = [
  { href: "/partner/dashboard", label: "Overview", icon: SquaresFour },
  { href: "/partner/cars", label: "My cars", icon: CarProfile },
  { href: "/partner/trips", label: "Trips", icon: MapTrifold },
  { href: "/partner/earnings", label: "Earnings & payouts", icon: Wallet },
  { href: "/partner/contract", label: "Contract", icon: Signature },
  { href: "/partner/settings", label: "Settings", icon: GearSix },
];

/** Active on the page itself and on its nested pages. */
export const isPartnerNavActive = (pathname: string | null, href: string) =>
  !!pathname && (pathname === href || pathname.startsWith(`${href}/`));
