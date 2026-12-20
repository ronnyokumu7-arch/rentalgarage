// src/app/client/bookings/page.tsx
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Car,
  CalendarBlank,
  Clock,
  CheckCircle,
  XCircle,
  WarningCircle,
  ArrowRight,
  Plus,
} from "@phosphor-icons/react";

import { useClientAuth } from "@/context/ClientAuthProvider";
import { clientsApi, type PortalBooking } from "@/lib/api/clients";

// Flip to true once /client/bookings/new exists.
const NEW_BOOKING_ENABLED = false;

type BookingTab = "upcoming" | "history";

export default function ClientBookingsPage() {
  const { client, isLoading: authLoading } = useClientAuth();
  const [bookings, setBookings] = useState<PortalBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<BookingTab>("upcoming");

  const loadBookings = useCallback(() => {
    setLoading(true);
    setError("");
    clientsApi
      .getMyBookings({ page_size: 200 })
      .then((data) => setBookings(data))
      .catch((err) => {
        console.error("Failed to fetch client bookings:", err);
        setError(
          err?.response?.data?.message || "We couldn't load your bookings. Please try again."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!client) {
      setLoading(false);
      return;
    }
    loadBookings();
  }, [authLoading, client, loadBookings]);

  const { upcoming, history } = useMemo(() => {
    const upcomingStatuses = ["pending", "confirmed", "active"];
    return {
      upcoming: bookings.filter((b) => upcomingStatuses.includes(b.status)),
      history: bookings.filter((b) => !upcomingStatuses.includes(b.status)),
    };
  }, [bookings]);

  const currentList = activeTab === "upcoming" ? upcoming : history;

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink font-display tracking-tight">
            My Bookings
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Track your upcoming trips and view your rental history.
          </p>
        </div>
        {NEW_BOOKING_ENABLED && (
          <Link
            href="/client/bookings/new"
            className="btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold"
          >
            <Plus size={18} weight="bold" />
            New Booking
          </Link>
        )}
      </div>

      {/* Load error */}
      {error && (
        <div className="p-4 rounded-xl bg-danger-bg border border-danger-border text-danger-text text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" /> {error}
          </span>
          <button
            onClick={loadBookings}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface border border-surface-border hover:bg-surface-hover transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 bg-bg-elevated rounded-xl w-fit border border-surface-border">
        <button
          onClick={() => setActiveTab("upcoming")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === "upcoming"
              ? "bg-surface text-ink shadow-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === "history"
              ? "bg-surface text-ink shadow-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          History ({history.length})
        </button>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {currentList.length === 0 && !error ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-surface rounded-2xl border border-surface-border shadow-card p-12 flex flex-col items-center justify-center text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-primary-muted flex items-center justify-center mb-4">
              <CalendarBlank size={32} className="text-primary" />
            </div>
            <h3 className="text-lg font-bold text-ink font-display mb-2">
              {activeTab === "upcoming" ? "No upcoming trips" : "No booking history"}
            </h3>
            <p className="text-sm text-ink-muted max-w-md mb-6">
              {activeTab === "upcoming"
                ? "You don't have any active or pending reservations."
                : "You haven't completed any bookings yet."}
            </p>
            {activeTab === "upcoming" && NEW_BOOKING_ENABLED && (
              <Link
                href="/client/bookings/new"
                className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
              >
                <Plus size={16} weight="bold" /> Make a Booking
              </Link>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {currentList.map((booking) => (
              <BookingCard key={booking.id} booking={booking} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Booking Card Component ────────────────────────────────────────────────
function BookingCard({ booking }: { booking: PortalBooking }) {
  const statusConfig = getStatusConfig(booking.status);
  const startDate = new Date(booking.start_date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const endDate = new Date(booking.end_date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 flex flex-col h-full hover:shadow-card-hover transition-shadow"
    >
      {/* Top Row: Status & Number */}
      <div className="flex items-start justify-between mb-4">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusConfig.bgClass}`}
        >
          {statusConfig.icon}
          {statusConfig.label}
        </span>
        <span className="text-xs text-ink-muted font-mono">
          #{booking.booking_number || booking.id}
        </span>
      </div>

      {/* Middle: Vehicle & Dates */}
      <div className="flex-1 space-y-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-bg-elevated flex items-center justify-center shrink-0">
            <Car size={20} className="text-ink-muted" weight="bold" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-ink font-display text-sm truncate">
              {booking.vehicle_name || booking.vehicle_plate || "Vehicle"}
            </p>
            <p className="text-xs text-ink-muted truncate">
              {booking.pickup_location || "Standard Pickup"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-muted bg-bg/50 p-2.5 rounded-lg border border-surface-border-subtle">
          <Clock size={14} weight="bold" />
          <span>
            {startDate} <span className="text-ink-faint mx-1">→</span> {endDate}
          </span>
        </div>
      </div>

      {/* Bottom: Price & Action */}
      <div className="flex items-center justify-between pt-4 border-t border-surface-border">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Total</p>
          <p className="text-lg font-bold text-ink font-display">
            {booking.currency_code} {Number(booking.total_amount || 0).toLocaleString()}
          </p>
        </div>
        <Link
          href={`/client/bookings/${booking.id}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary bg-primary-muted hover:bg-primary/20 transition-colors"
        >
          View Details <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </motion.div>
  );
}

// ─── Helper: Status Configuration ──────────────────────────────────────────
function getStatusConfig(status: string) {
  switch (status) {
    case "active":
      return {
        label: "Active",
        bgClass: "bg-status-active text-status-active border-status-active-border",
        icon: <CheckCircle size={12} weight="fill" />,
      };
    case "confirmed":
      return {
        label: "Confirmed",
        bgClass: "bg-status-confirmed text-status-confirmed border-status-confirmed-border",
        icon: <CheckCircle size={12} weight="fill" />,
      };
    case "pending":
      return {
        label: "Pending",
        bgClass: "bg-status-pending text-status-pending border-status-pending-border",
        icon: <Clock size={12} weight="fill" />,
      };
    case "completed":
      return {
        label: "Completed",
        bgClass: "bg-status-completed text-status-completed border-status-completed-border",
        icon: <CheckCircle size={12} weight="fill" />,
      };
    case "cancelled":
      return {
        label: "Cancelled",
        bgClass: "bg-status-cancelled text-status-cancelled border-status-cancelled-border",
        icon: <XCircle size={12} weight="fill" />,
      };
    default:
      return {
        label: status,
        bgClass: "bg-surface-hover text-ink-muted border-surface-border",
        icon: <WarningCircle size={12} weight="fill" />,
      };
  }
}
