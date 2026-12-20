// src/lib/nav-config.tsx
"use client";

import {
  SquaresFour,
  Buildings,
  CreditCard,
  ChartLineUp,
  GearSix,
  CalendarCheck,
  AddressBook,
  UsersThree,
  CarProfile,
  SteeringWheel,
  Handshake,
  Wallet,
  HardDrives,
  Lifebuoy,
  ListChecks,
} from "@phosphor-icons/react/ssr";
import type { Icon, IconProps } from "@phosphor-icons/react";

export interface NavChild {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  href?: string;
  icon: React.ElementType;
  children?: NavChild[];
  /** Hidden from the mobile navigation drawer. Desktop sidebar keeps it. */
  hiddenOnMobile?: boolean;
}

// ── NAV ICONS ─────────────────────────────────────────────────────────────────
// One Phosphor icon per section. Menus pick the weight: "regular" normally,
// "fill" when the section is selected (same as the partner and client portals).
const navIcon = (Glyph: Icon) => {
  const NavIcon = ({ size = 20, weight = "regular", className = "" }: IconProps) => (
    <Glyph
      size={size}
      weight={weight}
      className={`transition-transform duration-200 group-hover/nav:scale-110 ${className}`}
      aria-hidden="true"
    />
  );
  NavIcon.displayName = `NavIcon(${Glyph.displayName ?? "Icon"})`;
  return NavIcon;
};

const PremiumDashboardIcon = navIcon(SquaresFour);
const PremiumCalendarIcon = navIcon(CalendarCheck);
const PremiumContactIcon = navIcon(AddressBook);
const PremiumPartnersIcon = navIcon(Handshake);
const PremiumTeamIcon = navIcon(UsersThree);
const PremiumWalletIcon = navIcon(Wallet);
const PremiumBarChartIcon = navIcon(ChartLineUp);
const PremiumSettingsIcon = navIcon(GearSix);
const PremiumBuildingIcon = navIcon(Buildings);
const PremiumCreditCardIcon = navIcon(CreditCard);
const PremiumServerIcon = navIcon(HardDrives);
const PremiumLifeBuoyIcon = navIcon(Lifebuoy);
const PremiumTasksIcon = navIcon(ListChecks);
const PremiumDriversIcon = navIcon(SteeringWheel);
const PremiumFleetIcon = navIcon(CarProfile);

// ─── EXPORTABLE ICON MAP ──────────────────────────────────────────────────────
export const navIconMap: Record<string, React.ElementType> = {
  Dashboard: PremiumDashboardIcon,
  Bookings: PremiumCalendarIcon,
  Clients: PremiumContactIcon,
  Fleet: PremiumFleetIcon,
  Financials: PremiumWalletIcon,
  Reports: PremiumBarChartIcon,
  Settings: PremiumSettingsIcon,
  Partners: PremiumPartnersIcon,
  Team: PremiumTeamIcon,
  Drivers: PremiumDriversIcon,
  Tasks: PremiumTasksIcon,
  Agencies: PremiumBuildingIcon,
  Subscriptions: PremiumCreditCardIcon,
  System: PremiumServerIcon,
  Support: PremiumLifeBuoyIcon,
};

// ─── SUPER ADMIN NAVIGATION ───────────────────────────────────────────────────
export const superAdminNav: NavItem[] = [
  { label: "Dashboard", href: "/super-admin", icon: PremiumDashboardIcon },
  { label: "Agencies", href: "/super-admin/agencies", icon: PremiumBuildingIcon },
  { label: "Subscriptions", href: "/super-admin/subscriptions", icon: PremiumCreditCardIcon },
  { label: "Reports", href: "/super-admin/reports", icon: PremiumBarChartIcon },
  { label: "System", href: "/super-admin/system", icon: PremiumServerIcon },
  { label: "Settings", href: "/super-admin/settings", icon: PremiumSettingsIcon },
  { label: "Support", href: "/super-admin/support", icon: PremiumLifeBuoyIcon },
];

// ─── TENANT ADMIN NAVIGATION ──────────────────────────────────────────────────
export const tenantAdminNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: PremiumDashboardIcon },
  { label: "Bookings", href: "/dashboard/bookings", icon: PremiumCalendarIcon },
  { label: "Clients", href: "/dashboard/clients", icon: PremiumContactIcon },
  { label: "Fleet", href: "/dashboard/fleet", icon: PremiumFleetIcon },
  { label: "Drivers", href: "/dashboard/drivers", icon: PremiumDriversIcon },
  { label: "Partners", href: "/dashboard/partners", icon: PremiumPartnersIcon },
  { label: "Team", href: "/dashboard/users", icon: PremiumTeamIcon },
  { label: "Financials", href: "/dashboard/financials", icon: PremiumWalletIcon },
  { label: "Reports", href: "/dashboard/reports", icon: PremiumBarChartIcon },
  { label: "Tasks", href: "/dashboard/tasks", icon: PremiumTasksIcon },
  { label: "Settings", href: "/dashboard/settings", icon: PremiumSettingsIcon },
];

// ─── INVESTOR NAVIGATION ──────────────────────────────────────────────────────
export const investorNav: NavItem[] = [
  { label: "Dashboard", href: "/investor/dashboard", icon: PremiumDashboardIcon },
  { label: "My Fleet", href: "/investor/fleet", icon: PremiumFleetIcon },
  { label: "Earnings", href: "/investor/earnings", icon: PremiumWalletIcon },
  { label: "Settings", href: "/investor/settings", icon: PremiumSettingsIcon },
];
