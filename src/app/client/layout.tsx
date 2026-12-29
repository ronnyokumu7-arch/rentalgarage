// src/app/client/layout.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClientAuthProvider, useClientAuth } from "@/context/ClientAuthProvider";
import AddEmailBanner from "@/components/client-portal/AddEmailBanner";
import LiveSync from "@/components/live/LiveSync";
import SiteMark from "@/components/brand/SiteMark";
import BrandArt from "@/components/brand/BrandArt";
import { useSiteBrand } from "@/context/site-brand";
import { hasWordmark } from "@/lib/site-brand";
import {
  CalendarCheck,
  SquaresFour as LayoutDashboard,
  Users,
  UserCircle,
  SignOut as LogOut,
  List as Menu,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import PersonName from "@/components/ui/PersonName";

// ─── Navigation Configuration ────────────────────────────────────────────────
const NAV_ITEMS = [
  { href: "/client/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/client/bookings", label: "My Bookings", icon: CalendarCheck },
  { href: "/client/drivers", label: "My Drivers", icon: Users },
  { href: "/client/profile", label: "Profile", icon: UserCircle },
];

// Active on the exact page AND on its nested pages (e.g. /client/bookings/12).
const isNavActive = (pathname: string | null, href: string) =>
  !!pathname && (pathname === href || pathname.startsWith(`${href}/`));

// ─── Sidebar Component ───────────────────────────────────────────────────────
function ClientSidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { client, logout } = useClientAuth();

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-64
          bg-surface border-r border-surface-border
          transform transition-transform duration-300 ease-in-out
          md:translate-x-0 md:static md:z-auto
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Brand Header */}
          <div className="flex items-center justify-between p-6 border-b border-surface-border">
            <Link href="/client/dashboard" className="flex items-center gap-2">
              <SiteMark />
            </Link>
            <button
              onClick={onClose}
              className="md:hidden p-1 rounded-ui hover:bg-surface-hover text-ink-muted"
              aria-label="Close menu"
            >
              <X size={20} weight="bold" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const isActive = isNavActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  aria-current={isActive ? "page" : undefined}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-ui text-sm font-medium transition-all
                    ${
                      isActive
                        ? "bg-primary-muted text-primary"
                        : "text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
                    }
                  `}
                >
                  <Icon size={20} weight={isActive ? "fill" : "regular"} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* User Profile & Logout */}
          <div className="p-4 border-t border-surface-border">
            <div className="flex items-center gap-3 mb-4 px-2">
              <div className="w-9 h-9 rounded-full bg-primary-muted flex items-center justify-center text-primary font-bold text-sm">
                {client?.full_name?.charAt(0).toUpperCase() || "C"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink-primary truncate">
                  <PersonName name={client?.full_name} fallback="Client" />
                </p>
                <p className="text-xs text-ink-muted truncate">{client?.email || client?.phone || "No email"}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-ui text-sm font-medium text-danger hover:bg-danger-bg transition-colors"
            >
              <LogOut size={18} weight="bold" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Content gate: loading / temporary failure / page ────────────────────────
function ClientContent({ children }: { children: React.ReactNode }) {
  const { client, isLoading, loadError, retry } = useClientAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <div className="w-16 h-16 rounded-ui bg-danger-bg flex items-center justify-center mb-4">
          <WarningCircle size={32} className="text-danger" weight="fill" />
        </div>
        <h2 className="text-lg font-bold text-ink font-display mb-2">Couldn't load your account</h2>
        <p className="text-sm text-ink-muted mb-6 max-w-md">
          This is usually a temporary connection problem. You're still signed in.
        </p>
        <button onClick={() => void retry()} className="btn-primary px-4 py-2 rounded-ui text-sm font-semibold">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      <LiveSync audience="client" sessionKey={client?.id ?? null} />
      <AddEmailBanner />
      {children}
    </>
  );
}

// ─── Main Client Shell ───────────────────────────────────────────────────────
function ClientShell({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const site = useSiteBrand();
  const siteName = site.name;
  const hasBrandArt = hasWordmark(site);

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      <ClientSidebar isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Top Bar */}
        <header className="md:hidden flex items-center justify-between p-4 bg-surface border-b border-surface-border">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-ui hover:bg-surface-hover text-ink-primary"
            aria-label="Open menu"
          >
            <Menu size={24} weight="bold" />
          </button>
          {hasBrandArt ? (
            <BrandArt kind="wordmark" className="h-6" priority />
          ) : (
            <span className="font-display font-bold text-lg text-ink-primary tracking-tight">{siteName}</span>
          )}
          <div className="w-10" /> {/* Spacer for centering */}
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
          <ClientContent>{children}</ClientContent>
        </main>
      </div>
    </div>
  );
}

// ─── Layout Export ───────────────────────────────────────────────────────────
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = ["/client/login", "/client/setup", "/client/forgot-password", "/client/reset-password"].includes(
    pathname ?? ""
  );

  return <ClientAuthProvider>{isPublic ? children : <ClientShell>{children}</ClientShell>}</ClientAuthProvider>;
}
