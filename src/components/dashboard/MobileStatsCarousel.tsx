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
        className="flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        onScroll={handleScroll}
      >
        {statsData.map((item, index) => {
          const isLinked = "href" in item && !!item.href;

          // ✅ Fixed h-[96px] container ensures every card is identical size
          const innerContent = (
            <div
              className={`w-full h-[96px] bg-surface rounded-ui border border-surface-border shadow-card p-3.5 flex flex-col justify-between transition-all duration-300 ${isLinked ? "cursor-pointer hover:border-[var(--color-primary)]/40 group/card" : ""} ${scrollIndex === index ? "border-primary/30" : ""}`}
            >
              {/* Top Section: Label, Value, Trend */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <p className="truncate text-2xs font-medium text-ink-muted">{item.label}</p>
                    <p className="truncate font-display text-base font-bold tracking-tight text-ink-primary">
                      {item.value}
                    </p>

                    <div className="flex items-center gap-1.5 min-w-0">
                      {item.trend && (
                        <span
                          className={`flex items-center gap-0.5 text-3xs font-bold shrink-0 ${item.trend.textColor}`}
                        >
                          <item.trend.icon size={10} weight="bold" aria-hidden="true" />
                          {item.trend.value}
                        </span>
                      )}
                      {item.subtext && (
                        <span
                          className={`text-3xs truncate ${isLinked ? "text-ink-subtle group-hover/card:text-ink-muted" : "text-ink-subtle"}`}
                        >
                          {item.subtext}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-ui ${
                      item.tone === "warning" ? "bg-warning-bg text-warning-text" : "bg-primary-muted text-primary-text"
                    }`}
                  >
                    <item.icon size={14} aria-hidden="true" />
                  </span>
                </div>
              </div>

              {/* Bottom Section: Dots + CTA */}
              <div className="flex items-center justify-between h-4">
                <div className="flex items-center gap-1">
                  {statsData.map((_, dotIndex) => (
                    <button
                      key={dotIndex}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToIndex(dotIndex);
                      }}
                    >
                      <div
                        className={`transition-all duration-300 rounded-full ${dotIndex === scrollIndex ? "w-4 h-1 bg-primary" : "w-1 h-1 bg-ink-faint/40 hover:bg-ink-muted"}`}
                      />
                    </button>
                  ))}
                </div>
                {isLinked && (
                  <span className="text-3xs font-bold text-[var(--color-primary)] flex items-center gap-0.5 opacity-80 group-hover/card:opacity-100 group-hover/card:translate-x-0.5 transition-all leading-none">
                    Get paid <ChevronRight size={10} aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          );

          return (
            <div
              key={item.id}
              className="animate-in fade-in slide-in-from-right-3 animate-duration-200 snap-start flex-shrink-0 flex"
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
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-surface to-transparent pointer-events-none" />
    </div>
  );
}
