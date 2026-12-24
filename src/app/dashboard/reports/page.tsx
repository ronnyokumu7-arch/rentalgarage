// src/app/dashboard/reports/page.tsx
"use client";

import { ChartLine as LineChart } from "@phosphor-icons/react/ssr";
import PageHeader from "@/components/ui/PageHeader";

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Business intelligence, revenue analytics, and operational insights."
        icon={LineChart}
      />

      <div className="p-12 text-center bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] animate-in fade-in animate-duration-300">
        <LineChart size={48} className="mx-auto text-[var(--color-ink-subtle)] mb-4" aria-hidden="true" />
        <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">Reports & Analytics Hub</h3>
        <p className="text-sm text-[var(--color-ink-muted)] max-w-md mx-auto">
          Revenue dashboards, vehicle utilization reports, client retention metrics, and operational KPIs coming soon.
        </p>
      </div>
    </div>
  );
}
