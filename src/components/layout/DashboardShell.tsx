"use client";

import { ReactNode, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Topbar from "./TopBar";
import BottomNav from "./BottomNav";
import PullUpNav from "./PullUpNav";
import type { NavItem } from "@/lib/nav-config";
import { PageHeaderProvider, usePageHeader } from "@/context/page-header-context";

/** Opened many times a day, on phones above all. */
const DAILY_PAGES = ["/dashboard", "/dashboard/bookings", "/dashboard/clients", "/dashboard/fleet"];

interface DashboardShellProps {
  children: ReactNode;
  navItems: NavItem[];
}

export default function DashboardShell({ children, navItems }: DashboardShellProps) {
  return (
    <PageHeaderProvider>
      <ShellInner navItems={navItems}>{children}</ShellInner>
    </PageHeaderProvider>
  );
}

function ShellInner({ children, navItems }: { children: ReactNode; navItems: NavItem[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const { header } = usePageHeader();

  // Load the daily pages' code quietly once the app is idle, so the first
  // tap on them doesn't wait for it. Only the page frames come from the
  // server here; no agency data is fetched by this.
  useEffect(() => {
    const run = () => DAILY_PAGES.forEach((href) => router.prefetch(href));
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(run, 2000);
    return () => window.clearTimeout(t);
  }, [router]);

  return (
    <div className="min-h-screen text-ink flex transition-colors duration-300 bg-[var(--color-shell,var(--color-bg))]">
      {/* Desktop Sidebar */}
      {/* Icon rail, VS Code style. Its width is set here only; the sidebar fills it. */}
      <div className="app-rail-wrap hidden lg:block fixed inset-y-0 left-0 z-40 w-[50px]">
        <Sidebar navItems={navItems} />
      </div>

      {/* Main Content — this column owns the scroll */}
      {/* app-canvas: the Premium theme's glow panel (globals.css). */}
      <div className="app-canvas flex-1 flex flex-col min-w-0 lg:pl-[50px] h-screen overflow-hidden">
        {/* TopBar is sticky within its own column, and the column is the scroll parent */}
        <Topbar pageTitle={header.title} pageDescription={header.description} onInfoClick={header.onInfoClick} />

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto">
          {/* A short CSS fade-in per page. It never waits for the old page to
              leave, so moving between pages starts at once. */}
          <main
            key={pathname}
            className="animate-in fade-in slide-up animate-duration-200 px-4 sm:px-6 lg:px-8 py-4 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] lg:pb-8"
          >
            <div className="space-y-6">{children}</div>
          </main>
        </div>
      </div>

      {/* Permanent bottom bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[62]">
        <BottomNav navItems={navItems} />
      </div>

      {/* Pull-up drawer (behind the bar, peeks above it) */}
      <PullUpNav navItems={navItems} />

    </div>
  );
}
