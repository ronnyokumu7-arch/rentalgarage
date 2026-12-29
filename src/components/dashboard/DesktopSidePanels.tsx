// src/components/dashboard/DesktopSidePanels.tsx
"use client";

// Fleet Status on the desktop Dashboard. (Needs Attention lives in
// components/dashboard/attention.)

import Link from "next/link";
import { CarProfile } from "@phosphor-icons/react/ssr";

import { WidgetHeader } from "@/components/dashboard/WidgetParts";

export function DesktopFleetStatus({ vehicles }: { vehicles: any[] }) {
  const count = (status: string) => vehicles.filter((v) => v.status === status).length;
  const stats = [
    { label: "Available", status: "available", count: count("available"), dot: "bg-success" },
    { label: "Rented", status: "rented", count: count("rented"), dot: "bg-primary" },
    { label: "In service", status: "maintenance", count: count("maintenance"), dot: "bg-warning" },
  ];
  const working = vehicles.length - count("maintenance");

  return (
    <section
      aria-label="Fleet status"
      className="overflow-hidden rounded-ui border border-surface-border bg-surface shadow-card"
    >
      <WidgetHeader
        icon={CarProfile}
        title="Fleet Status"
        subtitle={`${working} of ${vehicles.length} cars on the road`}
      />
      <div className="grid grid-cols-3 gap-3 p-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={`/dashboard/fleet?status=${stat.status}`}
            className="rounded-ui border border-surface-border bg-surface-sunken/60 p-3 transition-colors hover:border-primary/30 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <span className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${stat.dot}`} aria-hidden="true" />
              <span className="truncate text-2xs font-medium text-ink-muted">{stat.label}</span>
            </span>
            <span className="mt-1 block font-display text-xl font-bold text-ink-primary">{stat.count}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
