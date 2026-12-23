// src/components/fleet/mobile/FleetBanners.tsx
"use client";

import { WarningCircle } from "@phosphor-icons/react/ssr";
import type { VehicleStatus } from "@/lib/types";

interface FleetBannersProps {
  loading: boolean;
  needsAttentionCount: number;
  filteredVehicles: { id: number }[]; // Simplified for length check
  statusFilter: VehicleStatus | "" | "mileage_due" | "needs_attention";
  setStatusFilter: (v: VehicleStatus | "" | "mileage_due" | "needs_attention") => void;
  hidden: boolean;
}

export default function FleetBanners({
  loading,
  needsAttentionCount,
  filteredVehicles,
  statusFilter,
  setStatusFilter,
  hidden,
}: FleetBannersProps) {
  return (
    <div className={`px-3 ${hidden ? "hidden" : ""}`}>
      {/* ✅ UNIFIED BANNER: Triggers the consolidated "needs_attention" filter */}
      {!loading && needsAttentionCount > 0 && statusFilter !== "needs_attention" && (
        <button
          type="button"
          onClick={() => setStatusFilter("needs_attention")}
          className="w-full flex items-center justify-start gap-2 py-3 px-1 text-amber-600 dark:text-amber-400 hover:opacity-80 transition-opacity text-xs font-semibold"
        >
          <WarningCircle size={14} aria-hidden="true" />
          {needsAttentionCount} {needsAttentionCount === 1 ? "vehicle needs" : "vehicles need"} your attention
          <span className="opacity-70">→</span>
        </button>
      )}

      {/* ✅ ACTIVE FILTER STATE: Shows when "needs_attention" is applied */}
      {!loading && statusFilter === "needs_attention" && (
        <div className="w-full flex items-center justify-between py-3 px-1 text-blue-600 dark:text-blue-400 text-xs font-semibold">
          <span className="flex items-center gap-2">
            <WarningCircle size={14} aria-hidden="true" />
            Viewing {filteredVehicles.length} {filteredVehicles.length === 1 ? "vehicle needing" : "vehicles needing"}{" "}
            attention
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter("")}
            className="text-xs font-bold px-2 py-1 rounded-ui bg-blue-500/15 hover:bg-blue-500/25 transition-colors"
          >
            Clear Filter
          </button>
        </div>
      )}
    </div>
  );
}
