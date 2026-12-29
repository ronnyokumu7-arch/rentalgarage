// src/components/dashboard/MobileStatsCarousel.tsx
"use client";

import { useRef, useState } from "react";
import {
  TrendUp as TrendingUp,
  TrendDown as TrendingDown,
  Receipt,
  Wallet,
  CalendarDots as CalendarRange,
  Calendar,
  CaretRight as ChevronRight,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";

interface MobileStatsCarouselProps {
  thisWeekRevenue: number;
  lastWeekRevenue: number;
  weekOverWeekPercent: string;
  isWeekGrowth: boolean;

  mtdRevenue: number;
  lastMonthRevenue: number;
  monthOverMonthPercent: string;
  isPositiveGrowth: boolean;

  thisYearRevenue?: number | null;
  lastYearSamePeriodRevenue?: number | null;
  yearOverYearPercent?: string | null;
  isYearGrowth?: boolean;

  pendingPayments: number;

  commission: any;
}

export default function MobileStatsCarousel(props: MobileStatsCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollIndex, setScrollIndex] = useState(0);
  const cardWidth = 200;

  const {
    thisWeekRevenue = 0,
    weekOverWeekPercent = "0.0",
    isWeekGrowth = false,
    mtdRevenue = 0,
    monthOverMonthPercent = "0.0",
    isPositiveGrowth = false,
    thisYearRevenue = null,
    lastYearSamePeriodRevenue = null,
    yearOverYearPercent = null,
    isYearGrowth = false,
    pendingPayments = 0,
    commission = null,
  } = props;

  // ✅ REORDERED: Week → Month → Pending → Year → Commission
  const statsData = [
    {
      id: "week",
      label: "This week",
      value: `KES ${thisWeekRevenue.toLocaleString()}`,
      subtext: "Earned",
      trend: {
        value: `${isWeekGrowth ? "+" : ""}${weekOverWeekPercent}%`,
        positive: isWeekGrowth,
        icon: isWeekGrowth ? TrendingUp : TrendingDown,
        textColor: isWeekGrowth ? "text-success-text" : "text-danger-text",
      },
      icon: CalendarRange,
      tone: "brand",
    },
    {
      id: "month",
      label: "This month",
      value: `KES ${mtdRevenue.toLocaleString()}`,
      subtext: "Earned",
      trend: {
        value: `${isPositiveGrowth ? "+" : ""}${monthOverMonthPercent}%`,
        positive: isPositiveGrowth,
        icon: isPositiveGrowth ? TrendingUp : TrendingDown,
        textColor: isPositiveGrowth ? "text-success-text" : "text-danger-text",
      },
      icon: TrendingUp,
      tone: "brand",
    },
    ...(pendingPayments > 0
      ? [
          {
            id: "pending",
            label: "Waiting to be paid",
            value: `KES ${pendingPayments.toLocaleString()}`,
            subtext: "Unpaid invoices",
            icon: Receipt,
            tone: "warning",
            href: "/dashboard/financials?tab=invoices",
          },
        ]
      : []),
    ...(thisYearRevenue != null && lastYearSamePeriodRevenue != null && yearOverYearPercent != null
      ? [
          {
            id: "year",
            label: "This year",
            value: `KES ${thisYearRevenue.toLocaleString()}`,
            subtext: "Earned",
            trend: {
              value: `${isYearGrowth ? "+" : ""}${yearOverYearPercent}%`,
              positive: !!isYearGrowth,
              icon: isYearGrowth ? TrendingUp : TrendingDown,
              textColor: isYearGrowth ? "text-success-text" : "text-danger-text",
            },
            icon: Calendar,
            tone: "brand",
          },
        ]
      : []),
    ...(commission && commission.today_count > 0
      ? [
          {
            id: "platform",
            label: "Platform fee",
            value: `KES ${parseFloat(commission.today_total).toLocaleString()}`,
            subtext: `${commission.today_count} trip${commission.today_count !== 1 ? "s" : ""} today`,
            icon: Wallet,
            tone: "brand",
          },
        ]
      : []),
  ];

  const scrollToIndex = (index: number) => {
    if (!containerRef.current) return;
    containerRef.current.scrollTo({ left: index * (cardWidth + 12), behavior: "smooth" });
    setScrollIndex(index);
  };

  const handleScroll = () => {
    if (!containerRef.current) return;
    const newIndex = Math.round(containerRef.current.scrollLeft / (cardWidth + 12));
    if (newIndex !== scrollIndex && newIndex < statsData.length) {
      setScrollIndex(newIndex);
    }
  };

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="-mx-4 sm:-mx-6 flex items-stretch gap-3 overflow-x-auto overscroll-x-contain px-4 sm:px-6 no-scrollbar"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        onScroll={handleScroll}
      >
        {statsData.map((item, index) => {
          const isLinked = "href" in item && !!item.href;

          // Same layout as the shared StatCard: icon + label, the number, one line under it.
          const innerContent = (
            <div
              className={`flex h-full w-full flex-col gap-2 rounded-ui border bg-surface p-3.5 shadow-card transition-colors duration-200 ${
                scrollIndex === index ? "border-primary/30" : "border-surface-border"
              } ${isLinked ? "group/card active:border-primary/40" : ""}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-ui ${
                    item.tone === "warning" ? "bg-warning-bg text-warning-text" : "bg-primary-muted text-primary-text"
                  }`}
                >
                  <item.icon size={14} aria-hidden="true" />
                </span>
                <p className="truncate text-xs font-medium text-ink-muted">{item.label}</p>
              </div>

              <p className="truncate font-display text-lg font-bold tracking-tight text-ink-primary">{item.value}</p>

              <div className="mt-auto flex min-w-0 items-center justify-between gap-2 text-2xs">
                <span className="flex min-w-0 items-center gap-1">
                  {item.trend && (
                    <span className={`flex shrink-0 items-center gap-0.5 font-semibold ${item.trend.textColor}`}>
                      <item.trend.icon size={11} weight="bold" aria-hidden="true" />
                      {item.trend.value}
                    </span>
                  )}
                  {item.subtext && <span className="truncate text-ink-subtle">{item.subtext}</span>}
                </span>
                {isLinked && (
                  <span className="flex shrink-0 items-center gap-0.5 font-semibold text-primary-text">
                    Get paid <ChevronRight size={11} weight="bold" aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          );

          return (
            <div
              key={item.id}
              className="animate-in fade-in slide-in-from-right-3 animate-duration-200 flex-shrink-0 flex"
              style={{ width: cardWidth }}
            >
              {isLinked ? (
                <Link href={(item as any).href} className="w-full h-full">
                  {innerContent}
                </Link>
              ) : (
                <div className="w-full h-full">{innerContent}</div>
              )}
            </div>
          );
        })}
      </div>

      {statsData.length > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5" aria-hidden="true">
          {statsData.map((item, dotIndex) => (
            <button
              key={item.id}
              type="button"
              tabIndex={-1}
              onClick={() => scrollToIndex(dotIndex)}
              className="flex h-3 items-center"
            >
              <span
                className={`block rounded-full transition-[width,background-color] duration-300 ${
                  dotIndex === scrollIndex ? "h-1 w-4 bg-primary" : "h-1 w-1 bg-ink-faint/40"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
