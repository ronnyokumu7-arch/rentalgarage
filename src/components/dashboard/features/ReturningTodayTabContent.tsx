// src/components/dashboard/features/ReturningTodayTabContent.tsx
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "@/lib/notifications";
import {
  CarProfile,
  Clock,
  CircleNotch as Loader2,
  DotsThreeVertical as MoreVertical,
  CheckCircle as CheckCircle2,
  XCircle,
  Eye,
  User,
} from "@phosphor-icons/react/ssr";
import { bookingsApi } from "@/lib/api/bookings";
import BookingActionsSheet, { SheetAction } from "./BookingActionsSheet";
import type { Booking } from "@/lib/types";

interface ReturningTodayTabContentProps {
  returns: Booking[];
  loading: boolean;
  isOverdue: (rental: Booking) => boolean;
  refetch: () => Promise<void>;
}

const resolveField = (value: unknown, ...objectKeys: string[]): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, unknown>;
    for (const key of objectKeys) {
      const v = obj[key];
      if (v !== undefined && v !== null) return String(v);
    }
    if (obj["full_name"]) return String(obj["full_name"]);
    if (obj["name"]) return String(obj["name"]);
  }
  return String(value);
};

const formatPlate = (plate: string | null) => {
  if (!plate) return "—";
  return plate.replace(/([A-Za-z])(\d)/, "$1 $2").toUpperCase();
};

const returnRelative = (dateStr: string, isOverdue: boolean): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return "";
  const diff = d - Date.now();
  const abs = Math.abs(diff);
  const hours = Math.floor(abs / 3_600_000);
  const minutes = Math.floor((abs % 3_600_000) / 60_000);

  let core: string;
  if (hours === 0) core = `${minutes}m`;
  else if (hours < 24) core = minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  else core = `${Math.floor(hours / 24)}d`;

  return isOverdue ? `${core} overdue` : `in ${core}`;
};

export default function ReturningTodayTabContent({
  returns,
  loading,
  isOverdue,
  refetch,
}: ReturningTodayTabContentProps) {
  const router = useRouter();

  const handleComplete = async (bookingId: number) => {
    try {
      await bookingsApi.complete(bookingId);
      toast.success(APP_MESSAGES.vehicleReturned);
      await refetch();
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Action failed. Try again.";
      toast.error(message);
    }
  };

  const handleCancel = async (bookingId: number) => {
    try {
      await bookingsApi.cancel(bookingId, { reason: "agency_cancelled" });
      toast.success(APP_MESSAGES.bookingCancelled);
      await refetch();
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Action failed. Try again.";
      toast.error(message);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-[var(--color-ink-muted)]">
        <Loader2 size={24} className="animate-spin mb-3 text-[var(--color-primary)]" aria-hidden="true" />
        <p className="text-sm font-medium">Loading returns...</p>
      </div>
    );
  }

  if (returns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div className="w-14 h-14 rounded-ui bg-primary-muted text-primary-text flex items-center justify-center mb-3">
          <CheckCircle2 size={24} aria-hidden="true" />
        </div>
        <p className="text-sm font-bold text-[var(--color-ink)]">No vehicles returning</p>
        <p className="text-xs text-[var(--color-ink-muted)] mt-1">
          Active trips ending within 24 hours will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 animate-in fade-in animate-duration-200 max-h-[min(55vh,340px)] overflow-y-auto overflow-x-hidden custom-scrollbar pr-1 md:max-h-none md:overflow-visible">
      {returns.map((booking) => {
        const overdue = isOverdue(booking);
        const vehicle = booking.vehicle;
        const plate = vehicle?.plate_number ?? null;
        const vehicleLabel = vehicle ? `${vehicle.make} ${vehicle.model}` : "Vehicle";
        const clientName = resolveField(booking.client, "full_name", "name") || "Customer";
        const returnAt = booking.scheduled_return_at ?? booking.end_date;
        const clientInitials =
          clientName
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || "?";

        return (
          <div
            key={`returning-${booking.id}`}
            className={`group relative rounded-ui overflow-hidden border bg-[var(--color-surface)] hover:shadow-sm transition-all duration-200 ${
              overdue
                ? "border-danger-border hover:border-danger/60"
                : "border-[var(--color-surface-border)] hover:border-[var(--color-primary)]/40"
            }`}
          >
            <div className="p-3.5">
              {/* Row 1: Vehicle Identity + Menu */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-9 h-9 rounded-ui flex items-center justify-center flex-shrink-0 ${
                      overdue ? "bg-danger-bg text-danger-text" : "bg-primary-muted text-primary-text"
                    }`}
                  >
                    <CarProfile size={18} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-bold text-[var(--color-ink)] truncate">{vehicleLabel}</p>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono font-semibold text-[var(--color-ink-muted)]">
                        {formatPlate(plate)}
                      </span>
                      <span className="text-3xs text-[var(--color-ink-subtle)]">•</span>
                      <span className="text-2xs font-medium text-[var(--color-ink-muted)] truncate flex items-center gap-1">
                        <User size={10} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                        {clientName} ({clientInitials})
                      </span>
                    </div>
                  </div>
                </div>

                {/* MOBILE ONLY: 3-dots menu */}
                <div className="md:hidden relative flex-shrink-0">
                  <ReturningRentalMenu
                    bookingId={booking.id}
                    isOverdue={overdue}
                    onAction={refetch}
                    onView={() => router.push(`/dashboard/bookings/${booking.id}`)}
                  />
                </div>
              </div>

              {/* Row 2: Return Time & Status */}
              <div
                className={`mt-3 pt-3 border-t border-[var(--color-surface-border)]/40 flex items-center justify-between gap-3`}
              >
                <div className="flex items-center gap-2">
                  <Clock size={14} className={overdue ? "text-danger-text" : "text-ink-subtle"} aria-hidden="true" />
                  <div>
                    <p className={`text-xs font-bold ${overdue ? "text-danger-text" : "text-ink-primary"}`}>
                      {returnRelative(returnAt, overdue)}
                    </p>
                  </div>
                </div>

                {/* MOBILE ONLY: Details link */}
                <button
                  onClick={() => router.push(`/dashboard/bookings/${booking.id}`)}
                  className="md:hidden inline-flex items-center gap-1 text-2xs font-bold text-[var(--color-primary)] hover:opacity-80 transition-opacity flex-shrink-0"
                >
                  Details
                </button>

                {/* DESKTOP ONLY: Inline action buttons */}
                <div className="hidden md:flex items-center gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => router.push(`/dashboard/bookings/${booking.id}`)}
                    className="px-2.5 py-1 rounded-ui text-2xs font-bold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors"
                  >
                    View Trip
                  </button>
                  <button
                    onClick={() =>
                      // A late car: its page asks when it really came back.
                      overdue ? router.push(`/dashboard/bookings/${booking.id}`) : handleComplete(booking.id)
                    }
                    className="px-2.5 py-1 rounded-ui text-2xs font-bold text-success-text hover:bg-success-bg transition-colors"
                  >
                    {overdue ? "Return the car" : "Mark Returned"}
                  </button>
                  <button
                    onClick={() => handleCancel(booking.id)}
                    className="px-2.5 py-1 rounded-ui text-2xs font-bold text-danger-text hover:bg-danger-bg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface ReturningRentalMenuProps {
  bookingId: number;
  isOverdue: boolean;
  onAction: () => void | Promise<void>;
  onView: () => void;
}

function ReturningRentalMenu({ bookingId, isOverdue, onAction, onView }: ReturningRentalMenuProps) {
  const [open, setOpen] = useState(false);

  const handleComplete = async () => {
    try {
      await bookingsApi.complete(bookingId);
      toast.success(APP_MESSAGES.vehicleReturned);
      await onAction();
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Action failed. Try again.";
      toast.error(message);
      throw e;
    }
  };

  const handleCancel = async () => {
    try {
      await bookingsApi.cancel(bookingId, { reason: "agency_cancelled" });
      toast.success(APP_MESSAGES.bookingCancelled);
      await onAction();
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Action failed. Try again.";
      toast.error(message);
      throw e;
    }
  };

  const actions: SheetAction[] = [
    {
      kind: "view",
      label: "View Booking Details",
      icon: Eye,
      onClick: onView,
    },
    {
      kind: "action",
      label: isOverdue ? "Return the car" : "Mark as Returned",
      icon: CheckCircle2,
      tone: "success",
      // A late car: its page asks when it really came back.
      onClick: isOverdue ? onView : handleComplete,
    },
    {
      kind: "action",
      label: "Cancel Booking",
      icon: XCircle,
      tone: "danger",
      onClick: handleCancel,
    },
  ];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-all active:scale-95"
        aria-label="Return actions"
      >
        <MoreVertical size={15} aria-hidden="true" />
      </button>

      <BookingActionsSheet
        open={open}
        onClose={() => setOpen(false)}
        statusLabel={isOverdue ? "Overdue Return" : "Returning Soon"}
        statusTone={isOverdue ? "danger" : "success"}
        actions={actions}
      />
    </>
  );
}
