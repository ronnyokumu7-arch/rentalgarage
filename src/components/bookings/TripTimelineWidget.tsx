"use client";

import React from "react";
import {
  Calendar,
  Clock,
  Warning as AlertTriangle,
  MapPin,
  NavigationArrow as Navigation,
  CheckCircle as CheckCircle2,
  Timer,
  Sparkle as Sparkles,
} from "@phosphor-icons/react/ssr";
import { useTripTimeline } from "@/hooks/bookings/useTripTimeline";
import type { Booking } from "@/lib/types";
import { formatDateShort } from "@/components/bookings/booking_list/constants";
import StatusBadge from "@/components/ui/StatusBadge";

interface TripTimelineWidgetProps {
  booking: Booking;
}

export function TripTimelineWidget({ booking }: TripTimelineWidgetProps) {
  const { nodes, totalDays, tripProgress, isOverdue } = useTripTimeline(booking);

  // Extract location nodes dynamically from booking if present, or fallback to telemetry defaults
  const pickupLocation = booking.pickup_location || "Main Operations Hub";
  const returnLocation = booking.return_location || "Main Operations Hub";

  return (
    <div className="relative overflow-hidden p-6 bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-sm space-y-6">
      {/* Subtle Background Lighting Accent */}
      <div className="absolute -top-12 -left-12 w-36 h-36 bg-[var(--color-primary)]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-surface-border)] pb-5">
        <div className="flex items-center gap-3.5">
          <div className="relative flex items-center justify-center w-12 h-12 rounded-ui bg-gradient-to-br from-[var(--color-primary)]/15 to-[var(--color-primary)]/5 text-[var(--color-primary)] border border-[var(--color-primary)]/20 shadow-inner">
            <Timer size={22} aria-hidden="true" />
            {booking.status === "active" && !isOverdue && (
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[var(--color-surface)] animate-pulse" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xs font-mono font-bold uppercase tracking-widest text-[var(--color-ink-muted)]">
                Trip schedule
              </span>
              <StatusBadge label="Trip status" tone="brand" icon={Sparkles} size="sm" />
            </div>
            <p className="text-base font-bold text-[var(--color-ink)] tracking-tight mt-0.5">
              Duration:{" "}
              <span className="text-[var(--color-primary)] font-mono font-extrabold">
                {totalDays} {totalDays === 1 ? "Day" : "Days"}
              </span>
            </p>
          </div>
        </div>

        {/* Dynamic Contextual Status Alert Tags */}
        <div className="flex items-center gap-2">
          {isOverdue && <StatusBadge label="Return is overdue" tone="danger" icon={AlertTriangle} />}

          {booking.status === "active" && !isOverdue && (
            <StatusBadge label={`Trip in progress (${tripProgress}%)`} tone="brand" pulse />
          )}

          {booking.status === "completed" && <StatusBadge label="Trip completed" icon={CheckCircle2} />}
        </div>
      </div>

      {/* Vertical Tracking Line Node System */}
      <div className="relative pl-9 space-y-7 my-2">
        {/* Continuous Structural Background Tracking Line */}
        <div className="absolute left-[17px] top-3 bottom-3 w-0.5 bg-[var(--color-surface-hover)] rounded-full" />

        {/* Live Active Progress Fill Line Overlay */}
        {booking.status === "active" && (
          <div
            className={`absolute left-[17px] top-3 w-0.5 transition-all duration-700 ease-out rounded-full ${
              isOverdue ? "bg-[var(--color-danger)]" : "bg-[var(--color-primary)]"
            }`}
            style={{ height: `${Math.min(tripProgress, 100)}%` }}
          />
        )}

        {nodes.map((node, idx) => {
          const isActiveNode = booking.status === "active" && node.type === "pickup";
          const locationText = node.type === "pickup" ? pickupLocation : returnLocation;

          return (
            <div key={idx} className="relative group">
              {/* Outer Glowing Tracker Node Sphere */}
              <div
                className={`absolute -left-[27px] top-0.5 w-5 h-5 rounded-full border-2 bg-[var(--color-surface)] flex items-center justify-center transition-all duration-300 ${
                  node.isCompleted
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-[0_0_12px_rgba(var(--color-primary-rgb),0.35)]"
                    : "border-[var(--color-surface-border)] text-[var(--color-ink-muted)]"
                } ${isActiveNode ? "scale-125 ring-4 ring-[var(--color-primary)]/20" : ""}`}
              >
                {/* Node Center Icon */}
                {node.isCompleted ? (
                  <CheckCircle2 size={12} className="stroke-[3]" aria-hidden="true" />
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-current" />
                )}
              </div>

              {/* Node Metadata Blueprint Row */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3.5 rounded-ui bg-[var(--color-surface-hover)]/30 border border-[var(--color-surface-border)]/60 transition-all hover:border-[var(--color-primary)]/30 hover:bg-[var(--color-surface-hover)]/60">
                <div className="md:col-span-6 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold tracking-tight transition-colors ${
                        node.isCompleted ? "text-[var(--color-ink)]" : "text-[var(--color-ink-muted)]"
                      }`}
                    >
                      {node.title}
                    </span>
                    {node.type === "pickup" ? (
                      <StatusBadge label="Pickup" tone="info" size="sm" dot={false} />
                    ) : (
                      <StatusBadge label="Destination" tone="brand" size="sm" dot={false} />
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted)] font-medium flex items-center gap-1 truncate">
                    <MapPin size={12} className="text-[var(--color-primary)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{locationText}</span>
                  </p>
                </div>

                {/* Date & Time Pill Nodes */}
                <div className="md:col-span-6 flex flex-wrap items-center md:justify-end gap-2 text-xs">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] font-mono text-xs font-semibold text-[var(--color-ink)] shadow-xs">
                    <Calendar size={13} className="text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{node.dateString}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] font-mono text-xs font-semibold text-[var(--color-ink)] shadow-xs">
                    <Clock size={13} className="text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{node.timeString}</span>
                  </div>
                  {/* ✅ LIFECYCLE: Show actual return time for completed bookings */}
                  {node.type === "dropoff" && booking.status === "completed" && booking.actual_return_at && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-ui bg-success-bg border border-success-border font-mono text-xs font-semibold text-success-text shadow-xs">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Actual: {formatDateShort(booking.actual_return_at)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Operational Progress Tracker Bar */}
      {booking.status === "active" && (
        <div className="pt-3 border-t border-[var(--color-surface-border)] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-[var(--color-ink-muted)]">
            <span className="flex items-center gap-1">
              <Navigation size={13} className="text-[var(--color-primary)]" aria-hidden="true" /> Trip progress
            </span>
            <span className={isOverdue ? "text-[var(--color-danger)] font-bold" : "text-[var(--color-primary)]"}>
              {tripProgress}%
            </span>
          </div>
          <div className="w-full bg-[var(--color-surface-hover)] h-2 rounded-full overflow-hidden p-0.5 border border-[var(--color-surface-border)]">
            <div
              className={`h-full transition-all duration-700 rounded-full shadow-sm ${
                isOverdue ? "bg-[var(--color-danger)]" : "bg-gradient-to-r from-[var(--color-primary)] to-emerald-500"
              }`}
              style={{ width: `${Math.min(tripProgress, 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default TripTimelineWidget;
