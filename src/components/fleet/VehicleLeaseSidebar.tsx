// src/components/fleet/VehicleLeaseSidebar.tsx
"use client";

import { Pulse as Activity, TrendUp as TrendingUp } from "@phosphor-icons/react/ssr";
import type { Vehicle } from "@/lib/types";
import type { VehicleDerivedStats as Stats } from "@/hooks/fleet/useVehicleDetail";

interface VehicleLeaseSidebarProps {
  vehicle: Vehicle;
  stats: Stats;
}

export default function VehicleLeaseSidebar({ stats }: VehicleLeaseSidebarProps) {
  return (
    <div className="space-y-4">
      {/* Activity — always shown for all vehicles */}
      <div className="bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <Activity size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[var(--color-ink)] tracking-tight">Activity</h2>
        </div>
        <div className="space-y-2.5">
          <ActivityRow
            icon={<TrendingUp size={11} aria-hidden="true" />}
            label="Trips in last 30d"
            value={String(stats.last30dBookings)}
            tone="emerald"
          />
          <ActivityRow
            icon={<Activity size={11} aria-hidden="true" />}
            label="Total trips"
            value={String(stats.totalBookings)}
            tone="blue"
          />
          <ActivityRow
            icon={<TrendingUp size={11} aria-hidden="true" />}
            label="Utilization"
            value={`${stats.utilizationPct}%`}
            tone="purple"
          />
        </div>
      </div>
    </div>
  );
}

function ActivityRow({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "emerald" | "blue" | "purple";
}) {
  const colors = {
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  } as const;

  return (
    <div className="flex items-center gap-3">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${colors[tone]}`}>
        {icon}
      </div>
      <span className="text-xs text-[var(--color-ink-muted)] flex-1">{label}</span>
      <span className="text-xs font-bold text-[var(--color-ink)] tabular-nums">{value}</span>
    </div>
  );
}
