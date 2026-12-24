// src/components/dashboard/DesktopSidePanels.tsx
"use client";

// Fleet Status on the desktop Dashboard. (Needs Attention lives in
// components/dashboard/attention.)

export function DesktopFleetStatus({ vehicles }: { vehicles: any[] }) {
  const stats = [
    {
      label: "Available",
      count: vehicles.filter((v) => v.status === "available").length,
      color: "bg-success",
      bg: "bg-success/10",
    },
    {
      label: "Rented",
      count: vehicles.filter((v) => v.status === "rented").length,
      color: "bg-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Maintenance",
      count: vehicles.filter((v) => v.status === "maintenance").length,
      color: "bg-warning",
      bg: "bg-warning/10",
    },
  ];

  return (
    <div className="bg-surface border border-surface-border shadow-card rounded-ui p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs font-bold text-ink-muted uppercase tracking-wider">Fleet Status</p>
          <p className="text-xs text-ink-subtle mt-0.5">
            {vehicles.filter((v) => v.status !== "maintenance").length}/{vehicles.length} operational
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/10 border border-success/20">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
          </span>
          <span className="text-2xs font-bold text-success-text">Live</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className={`p-3 rounded-ui ${stat.bg} border border-surface-border`}>
            <div className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full ${stat.color}`} />
              <span className="text-2xs font-medium text-ink-muted">{stat.label}</span>
            </div>
            <p className="text-lg font-bold text-ink mt-1">{stat.count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
