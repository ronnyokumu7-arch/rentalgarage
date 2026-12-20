// src/app/client/dashboard/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Car,
  CalendarCheck,
  Users,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle,
  XCircle,
  WarningCircle,
} from "@phosphor-icons/react";

import { useClientAuth } from "@/context/ClientAuthProvider";
import { clientsApi, type PortalBooking } from "@/lib/api/clients";

// Flip to true once /client/bookings/new exists.
const NEW_BOOKING_ENABLED = false;

export default function ClientDashboardPage() {
  const { client, isLoading: authLoading } = useClientAuth();
  const [bookings, setBookings] = useState<PortalBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(() => {
    setLoading(true);
    setError("");
    clientsApi
      .getMyBookings()
      .then((data) => setBookings(data))
      .catch((err) => {
        console.error("Failed to fetch bookings:", err);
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

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  const activeBookings = bookings.filter(
    (b) => b.status === "active" || b.status === "confirmed"
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
      case "confirmed":
        return <CheckCircle size={16} className="text-status-active" weight="fill" />;
      case "pending":
        return <Clock size={16} className="text-status-pending" weight="fill" />;
      case "cancelled":
        return <XCircle size={16} className="text-status-cancelled" weight="fill" />;
      default:
        return <CheckCircle size={16} className="text-status-completed" weight="fill" />;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "active":
      case "confirmed":
        return "bg-status-active text-status-active border-status-active-border";
      case "pending":
        return "bg-status-pending text-status-pending border-status-pending-border";
      case "cancelled":
        return "bg-status-cancelled text-status-cancelled border-status-cancelled-border";
      default:
        return "bg-status-completed text-status-completed border-status-completed-border";
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink font-display tracking-tight">
            Welcome back, {client?.full_name?.split(" ")[0] || "Client"}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Here's what's happening with your rentals and drivers.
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
      </motion.div>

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

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Active Bookings"
          value={activeBookings.length.toString()}
          subtext="Currently in progress"
          icon={Car}
          gradient="from-violet-500 to-purple-600"
        />
        <StatCard
          label="Total Bookings"
          value={bookings.length.toString()}
          subtext="All time history"
          icon={CalendarCheck}
          gradient="from-emerald-500 to-teal-600"
        />
        <StatCard
          label="My Drivers"
          value="—"
          subtext="Manage in My Drivers"
          icon={Users}
          gradient="from-amber-500 to-orange-600"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/client/drivers" className="group block">
          <div className="h-full bg-surface rounded-2xl border border-surface-border shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-300 p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary-muted flex items-center justify-center">
                <Users size={20} className="text-primary" weight="bold" />
              </div>
              <div>
                <p className="font-semibold text-ink text-sm">Manage Drivers</p>
                <p className="text-xs text-ink-muted">Add or update your personal drivers</p>
              </div>
            </div>
            <ArrowRight size={20} className="text-ink-muted group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </div>
        </Link>

        <Link href="/client/profile" className="group block">
          <div className="h-full bg-surface rounded-2xl border border-surface-border shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-300 p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-secondary-muted flex items-center justify-center">
                <Users size={20} className="text-secondary" weight="bold" />
              </div>
              <div>
                <p className="font-semibold text-ink text-sm">Account Settings</p>
                <p className="text-xs text-ink-muted">Update your details and password</p>
              </div>
            </div>
            <ArrowRight size={20} className="text-ink-muted group-hover:text-secondary group-hover:translate-x-1 transition-all" />
          </div>
        </Link>
      </div>

      {/* Recent Bookings */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-surface rounded-2xl border border-surface-border shadow-card overflow-hidden"
      >
        <div className="flex items-center justify-between p-5 border-b border-surface-border">
          <h2 className="font-bold text-ink font-display text-lg">Recent Bookings</h2>
          <Link href="/client/bookings" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {bookings.length === 0 && !error ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary-muted flex items-center justify-center mx-auto mb-4">
              <Car size={32} className="text-primary" />
            </div>
            <h3 className="text-base font-bold text-ink mb-2">No bookings yet</h3>
            <p className="text-sm text-ink-muted max-w-sm mx-auto">
              Your bookings will appear here once your agency creates them for you.
            </p>
            {NEW_BOOKING_ENABLED && (
              <Link
                href="/client/bookings/new"
                className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold mt-6"
              >
                <Plus size={16} weight="bold" /> Make a Booking
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-surface-border">
            {bookings.slice(0, 5).map((booking) => (
              <Link
                key={booking.id}
                href={`/client/bookings/${booking.id}`}
                className="block p-4 sm:p-5 hover:bg-surface-hover transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-1 shrink-0">{getStatusIcon(booking.status)}</div>
                    <div className="min-w-0">
                      <p className="font-semibold text-ink text-sm truncate">
                        {booking.vehicle_name || booking.vehicle_plate || "Vehicle"}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5 truncate">
                        {booking.booking_number || `Booking #${booking.id}`} •{" "}
                        {new Date(booking.start_date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusBadgeClass(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ─── Reusable Stat Card Component ────────────────────────────────────────────
function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  gradient,
}: {
  label: string;
  value: string;
  subtext: string;
  icon: any;
  gradient: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 flex flex-col justify-between h-full"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
          <Icon size={20} className="text-white" weight="bold" />
        </div>
      </div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-1">
          {label}
        </p>
        <p className="text-2xl font-bold text-ink font-display tracking-tight">
          {value}
        </p>
        <p className="text-xs text-ink-subtle mt-1">{subtext}</p>
      </div>
    </motion.div>
  );
}
