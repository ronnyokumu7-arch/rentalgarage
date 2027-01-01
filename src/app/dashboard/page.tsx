// src/app/dashboard/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  SquaresFour as LayoutDashboard,
  Pulse as Activity,
  ChartBar as BarChart3,
  Money,
  Lightning as Zap,
  TrendUp as TrendingUp,
  Receipt,
  Wallet,
  CalendarDots as CalendarRange,
  ChartLine as LineChart,
} from "@phosphor-icons/react/ssr";

import { useDashboardStats } from "@/hooks/dashboard/useDashboardStats";
import { useNeedsAttention } from "@/hooks/dashboard/useNeedsAttention";
import ActionCenterWidget from "@/components/dashboard/ActionCenterWidget";
import RecentActivityWidget from "@/components/dashboard/RecentActivityWidget";
import FleetCalendar from "@/components/calendar/FleetCalendar";
import SoftLockBanner from "@/components/dashboard/SoftLockBanner";
import StatCard from "@/components/ui/StatCard";
import OutstandingBalanceBar from "@/components/dashboard/OutstandingBalanceBar";
import MobileStatsCarousel from "@/components/dashboard/MobileStatsCarousel";
import { MobileHeroEarnings } from "@/components/dashboard/MobileDashboardCards";
import MobileCarouselCard from "@/components/dashboard/mobile-carousel/MobileCarouselCard";
import { DesktopFleetStatus } from "@/components/dashboard/DesktopSidePanels";
import NeedsAttentionWidget from "@/components/dashboard/attention/NeedsAttentionWidget";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import PageHeader from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/layout/ShellSkeleton";
import { BELOW_LG_QUERY, useMediaQuery } from "@/hooks/useIsPhone";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "activity", label: "Bookings Calendar", icon: Activity },
  { id: "reports", label: "Analytics", icon: BarChart3 },
];

/** Phones and tablets: pull the widget column out to the screen edges and drop each widget's side borders, corners and shadow. */
const PHONE_BLEED = "-mx-4 sm:-mx-6 space-y-3 *:rounded-none *:border-x-0 *:shadow-none";

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  // Known on the first render, so a phone never builds the desktop dashboard first.
  const isMobile = useMediaQuery(BELOW_LG_QUERY) ?? false;

  const {
    loading,
    vehicles,
    commission,
    thisWeekRevenue,
    lastWeekRevenue,
    weekOverWeekPercent,
    isWeekGrowth,
    mtdRevenue,
    lastMonthRevenue,
    monthOverMonthPercent,
    isPositiveGrowth,
    thisYearRevenue,
    lastYearSamePeriodRevenue,
    yearOverYearPercent,
    isYearGrowth,
    pendingPayments,
  } = useDashboardStats();

  const alerts = useNeedsAttention();

  // Phones and tablets only have the overview tab.
  useEffect(() => {
    if (isMobile) setActiveTab("overview");
  }, [isMobile]);

  if (loading) {
    // The same outline the app shows while it opens, not a spinner.
    return <PageSkeleton />;
  }

  const currentTabInfo = {
    overview: {
      title: "Dashboard",
      description: "Real-time overview of your rental business performance",
      icon: (
        <LayoutDashboard
          size={28}
          weight="light"
          className="text-[var(--color-primary)] hidden sm:block"
          aria-hidden="true"
        />
      ),
    },
    activity: {
      title: "Bookings Calendar",
      description: "Visual overview of all upcoming and active rentals",
      icon: (
        <CalendarRange
          size={28}
          weight="light"
          className="text-[var(--color-primary)] hidden sm:block"
          aria-hidden="true"
        />
      ),
    },
    reports: {
      title: "Analytics",
      description: "Deep insights into your business performance",
      icon: (
        <LineChart
          size={28}
          weight="light"
          className="text-[var(--color-primary)] hidden sm:block"
          aria-hidden="true"
        />
      ),
    },
  }[activeTab as "overview" | "activity" | "reports"];

  const hasYearOverYearData = lastYearSamePeriodRevenue != null && lastYearSamePeriodRevenue > 0;
  const showPlatformFee = commission != null && commission.today_count > 0;

  const outstanding = commission ? parseFloat(commission.outstanding_balance) || 0 : 0;
  const desktopGridCols = showPlatformFee ? "lg:grid-cols-6" : "lg:grid-cols-5";

  return (
    <div className="space-y-4 sm:space-y-6 pb-6">
      {/* Header */}
      <PageHeader
        className="hidden sm:block"
        title={currentTabInfo.title}
        subtitle={currentTabInfo.description}
        icon={currentTabInfo.icon}
        actionsFrom="lg"
      >
        <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={(tabId) => setActiveTab(tabId)} />
      </PageHeader>

      {activeTab === "overview" && (
        <div key="overview" className="animate-in fade-in slide-up animate-duration-200 space-y-4 lg:space-y-6">
          {commission && (
            <SoftLockBanner
              outstandingBalance={commission.outstanding_balance}
              daysUntilLock={commission.days_until_lock}
            />
          )}

          {isMobile ? (
            <div className="space-y-3">
              <MobileHeroEarnings
                value={`KES ${thisYearRevenue.toLocaleString()}`}
                label="Earned this year"
                subtitle={
                  hasYearOverYearData
                    ? `Last year: KES ${lastYearSamePeriodRevenue!.toLocaleString()}`
                    : "Your total earnings this year"
                }
                changeLabel="vs last year"
                change={
                  hasYearOverYearData
                    ? { value: `${isYearGrowth ? "+" : ""}${yearOverYearPercent}%`, positive: isYearGrowth }
                    : undefined
                }
              />

              <MobileStatsCarousel
                thisWeekRevenue={thisWeekRevenue}
                lastWeekRevenue={lastWeekRevenue}
                weekOverWeekPercent={weekOverWeekPercent}
                isWeekGrowth={isWeekGrowth}
                mtdRevenue={mtdRevenue}
                lastMonthRevenue={lastMonthRevenue}
                monthOverMonthPercent={monthOverMonthPercent}
                isPositiveGrowth={isPositiveGrowth}
                thisYearRevenue={null}
                lastYearSamePeriodRevenue={null}
                yearOverYearPercent={null}
                isYearGrowth={false}
                pendingPayments={pendingPayments}
                commission={commission}
              />

              {outstanding > 0 && <OutstandingBalanceBar amount={outstanding} />}

              {/* Swiping section: edge to edge, slides in an inner box of fixed height. */}
              <MobileCarouselCard vehicles={vehicles} />

              {/* Phones: the widgets below run edge to edge (no side borders or
                  corners), so they read as one app screen, not boxes in a box. */}
              <div className={PHONE_BLEED}>
                {/* Phones: shown only when something needs sorting out. */}
                {alerts.totalCount > 0 && <NeedsAttentionWidget alerts={alerts} />}

                <ActionCenterWidget />
                <RecentActivityWidget includeBookings />
              </div>
            </div>
          ) : (
            <>
              <div className={`grid grid-cols-2 ${desktopGridCols} gap-4`}>
                <div className="col-span-2">
                  <StatCard
                    size="lg"
                    label="Earned this year"
                    value={`KES ${thisYearRevenue.toLocaleString()}`}
                    icon={Money}
                    note={
                      hasYearOverYearData
                        ? `Last year: KES ${lastYearSamePeriodRevenue!.toLocaleString()}`
                        : "Money collected since 1 January"
                    }
                    trend={
                      hasYearOverYearData
                        ? { value: `${isYearGrowth ? "+" : ""}${yearOverYearPercent}%`, positive: isYearGrowth }
                        : undefined
                    }
                    trendLabel="vs last year"
                  />
                </div>
                <StatCard
                  label="This week"
                  value={`KES ${thisWeekRevenue.toLocaleString()}`}
                  icon={CalendarRange}
                  note="None by this day last week"
                  trend={
                    weekOverWeekPercent !== null
                      ? { value: `${isWeekGrowth ? "+" : ""}${weekOverWeekPercent}%`, positive: isWeekGrowth }
                      : undefined
                  }
                  trendLabel="vs last week"
                />
                <StatCard
                  label="This month"
                  value={`KES ${mtdRevenue.toLocaleString()}`}
                  icon={TrendingUp}
                  note="None by this day last month"
                  trend={
                    monthOverMonthPercent !== null
                      ? { value: `${isPositiveGrowth ? "+" : ""}${monthOverMonthPercent}%`, positive: isPositiveGrowth }
                      : undefined
                  }
                  trendLabel="vs last month"
                />
                <StatCard
                  label="Waiting to be paid"
                  value={`KES ${pendingPayments.toLocaleString()}`}
                  icon={Receipt}
                  tone={pendingPayments > 0 ? "warning" : "brand"}
                  note={pendingPayments > 0 ? "Unpaid invoices" : "Nothing owed"}
                  href="/dashboard/financials?tab=invoices&status=owed"
                  linkLabel="Invoices"
                />
                {showPlatformFee && (
                  <StatCard
                    label="Platform fee today"
                    value={`KES ${parseFloat(commission.today_total).toLocaleString()}`}
                    icon={Wallet}
                    note={`From ${commission.today_count} trip${commission.today_count !== 1 ? "s" : ""}`}
                  />
                )}
              </div>

              {outstanding > 0 && <OutstandingBalanceBar amount={outstanding} />}

              <div className="grid lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2">
                  <ActionCenterWidget />
                </div>
                <div className="space-y-6">
                  <NeedsAttentionWidget alerts={alerts} />
                  <RecentActivityWidget includeBookings />
                  <DesktopFleetStatus vehicles={vehicles} />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {!isMobile && activeTab === "activity" && (
        <div key="activity" className="animate-in fade-in slide-up animate-duration-200">
          <FleetCalendar />
        </div>
      )}

      {!isMobile && activeTab === "reports" && (
        <div key="reports" className="animate-in fade-in slide-up animate-duration-200">
          <div className="bg-surface border border-surface-border shadow-card rounded-ui p-8 sm:p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-ui bg-primary/10 flex items-center justify-center mb-4">
              <BarChart3 size={32} className="text-primary" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-ink font-display mb-2">Reports & Analytics</h3>
            <p className="text-sm text-ink-muted max-w-md">
              Deep dive into your revenue, fleet utilization, and client retention metrics. This module is currently
              under development.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-ink-subtle">
              <Zap size={14} className="text-primary" aria-hidden="true" />
              Coming soon
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
