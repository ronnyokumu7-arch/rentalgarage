// src/app/client/bookings/[id]/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Car, MapPin, CalendarBlank, Clock, Money, User, XCircle, Phone } from "@phosphor-icons/react";

import { useClientAuth } from "@/context/ClientAuthProvider";
import { clientsApi, portalTotal, type PortalBooking } from "@/lib/api/clients";
import StatusBadge from "@/components/ui/StatusBadge";
import { BOOKING_STATUS, statusOf } from "@/lib/status";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import PersonName from "@/components/ui/PersonName";
import PaidBackList from "@/components/public-docs/PaidBackList";
import { clientRental } from "@/lib/invoice-price";

type LoadError = "not_found" | "failed" | null;

export default function ClientBookingDetailsPage() {
  const params = useParams();
  const { client, isLoading: authLoading } = useClientAuth();
  const [booking, setBooking] = useState<PortalBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LoadError>(null);

  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const bookingId = Number(rawId);

  // `silent` re-reads (live changes, returning to the tab) keep the page as it is.
  const loadBooking = useCallback(
    (silent = false) => {
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        setError("not_found");
        setLoading(false);
        return;
      }
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      clientsApi
        .getMyBooking(bookingId)
        .then((data) => setBooking(data))
        .catch((err) => {
          console.error("Failed to fetch booking:", err);
          if (!silent) setError(err?.response?.status === 404 ? "not_found" : "failed");
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [bookingId]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!client) {
      setLoading(false);
      return;
    }
    loadBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, client?.id, loadBooking]);

  useLiveRefresh(loadBooking, Boolean(client), ["bookings", "invoices", "contracts", "payments", "quotations"]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  if (error || !booking) {
    const notFound = error !== "failed";
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-16 h-16 rounded-ui bg-danger-bg flex items-center justify-center mb-4">
          <XCircle size={32} className="text-danger" />
        </div>
        <h2 className="text-lg font-bold text-ink font-display mb-2">
          {notFound ? "Booking not found" : "Couldn't load this booking"}
        </h2>
        <p className="text-sm text-ink-muted mb-6">
          {notFound
            ? "This booking may have been removed, or it isn't on your account."
            : "Something went wrong while loading. Please try again."}
        </p>
        <div className="flex items-center gap-3">
          {!notFound && (
            <button
              onClick={() => loadBooking()}
              className="px-4 py-2 rounded-ui text-sm font-semibold bg-surface border border-surface-border hover:bg-surface-hover transition-colors"
            >
              Retry
            </button>
          )}
          <Link href="/client/bookings" className="btn-primary px-4 py-2 rounded-ui text-sm font-semibold">
            Back to Bookings
          </Link>
        </div>
      </div>
    );
  }

  const status = statusOf(BOOKING_STATUS, booking.status);
  const startDate = formatDate(booking.start_date);
  const endDate = formatDate(booking.end_date);
  const pickupTime = formatTime(booking.pickup_at || booking.start_date);
  const returnTime = formatTime(booking.scheduled_return_at || booking.end_date);
  const days = booking.billable_days || 1;
  const rental = clientRental(Number(booking.daily_rate || 0), days, Number(booking.price_change || 0));
  // Chauffeur: the car and the driver, each per day.
  const driverFee = Number(booking.driver_fee_per_day || 0);

  return (
    <div className="space-y-6 pb-6 max-w-5xl mx-auto">
      {/* Top Navigation */}
      <div className="flex items-center gap-3">
        <Link
          href="/client/bookings"
          className="p-2 rounded-ui hover:bg-surface-hover text-ink-muted transition-colors"
          aria-label="Back to bookings"
        >
          <ArrowLeft size={20} weight="bold" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-muted font-mono">Booking #{booking.booking_number || booking.id}</p>
          <h1 className="text-lg sm:text-xl font-bold text-ink font-display tracking-tight truncate">
            Booking Details
          </h1>
        </div>
        <span className="hidden sm:inline-flex">
          <StatusBadge {...status} />
        </span>
      </div>

      {/* Mobile Status Badge */}
      <div className="sm:hidden">
        <StatusBadge {...status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ─── Main Column ─────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Trip Summary */}
          <SectionCard title="Trip Summary" icon={<Car size={20} className="text-primary" weight="bold" />}>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-ui bg-bg-elevated flex items-center justify-center shrink-0">
                  <Car size={20} className="text-ink-muted" weight="bold" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink font-display text-base">
                    {booking.vehicle_name || booking.vehicle_plate || "Vehicle"}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {booking.service_type ? formatServiceType(booking.service_type) : "Standard Rental"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <LocationRow
                  icon={<MapPin size={16} className="text-primary" weight="fill" />}
                  label="Pickup Location"
                  value={booking.pickup_location || "Agency Office"}
                />
                <LocationRow
                  icon={<MapPin size={16} className="text-secondary" weight="fill" />}
                  label="Return Location"
                  value={booking.return_location || booking.pickup_location || "Agency Office"}
                />
              </div>

              {booking.destination && (
                <LocationRow
                  icon={<MapPin size={16} className="text-info" weight="fill" />}
                  label="Destination"
                  value={booking.destination}
                />
              )}
            </div>
          </SectionCard>

          {/* Schedule */}
          <SectionCard title="Schedule" icon={<CalendarBlank size={20} className="text-primary" weight="bold" />}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ScheduleBlock
                label="Pickup"
                date={startDate}
                time={pickupTime}
                icon={<CalendarBlank size={18} className="text-primary" weight="fill" />}
              />
              <ScheduleBlock
                label="Return"
                date={endDate}
                time={returnTime}
                icon={<CalendarBlank size={18} className="text-secondary" weight="fill" />}
              />
            </div>
          </SectionCard>

          {/* Driver Info (if applicable) */}
          {booking.driver && (
            <SectionCard title="Driver Details" icon={<User size={20} className="text-primary" weight="bold" />}>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-brand flex items-center justify-center text-white font-bold text-xl shadow-md">
                  {booking.driver.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-ink font-display text-base truncate">
                    <PersonName name={booking.driver.full_name} />
                  </p>
                  {booking.driver.phone && (
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Phone size={12} weight="bold" />
                        {booking.driver.phone}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </SectionCard>
          )}

          {/* Cancellation (if applicable) */}
          {booking.status === "cancelled" && (
            <SectionCard title="Cancellation" icon={<XCircle size={20} className="text-primary" weight="bold" />}>
              <p className="text-sm text-ink">{booking.cancellation_reason || "This booking was cancelled."}</p>
              {booking.cancelled_at && (
                <p className="text-xs text-ink-muted mt-2">Cancelled on {formatDate(booking.cancelled_at)}</p>
              )}
            </SectionCard>
          )}
        </div>

        {/* ─── Sidebar Column ──────────────────────────────────────────── */}
        <div className="space-y-6">
          <SectionCard title="Pricing" icon={<Money size={20} className="text-primary" weight="bold" />}>
            <div className="space-y-3">
              {rental.perDay != null && (
                <PriceRow
                  label={driverFee > 0 ? "Car per day" : "Daily Rate"}
                  value={rental.perDay}
                  currency={booking.currency_code}
                />
              )}
              {(days > 1 || rental.perDay == null) && (
                <PriceRow
                  label={`${days} ${days === 1 ? "Day" : "Days"}`}
                  value={rental.amount}
                  currency={booking.currency_code}
                  muted
                />
              )}
              {driverFee > 0 && (
                <PriceRow
                  label={`Driver · ${days} ${days === 1 ? "day" : "days"} × ${driverFee.toLocaleString()}`}
                  value={driverFee * days}
                  currency={booking.currency_code}
                />
              )}
              {Number(booking.toll_fees) > 0 && (
                <PriceRow label="Toll Fees" value={booking.toll_fees} currency={booking.currency_code} />
              )}
              {Number(booking.parking_fees) > 0 && (
                <PriceRow label="Parking Fees" value={booking.parking_fees} currency={booking.currency_code} />
              )}
              {Number(booking.delivery_fee) > 0 && (
                <PriceRow label="Delivery Fee" value={booking.delivery_fee} currency={booking.currency_code} />
              )}

              {/* A higher price is already in the rental above; only a lower one shows. */}
              {Number(booking.price_change || 0) < 0 && (
                <PriceRow
                  label="Price adjustment"
                  value={Math.abs(Number(booking.price_change))}
                  currency={booking.currency_code}
                  muted
                  minus
                />
              )}

              {Number(booking.discount_amount) > 0 && (
                <PriceRow
                  label="Discount"
                  value={booking.discount_amount}
                  currency={booking.currency_code}
                  muted
                  minus
                />
              )}

              <div className="pt-3 mt-3 border-t border-surface-border">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-ink">Total</p>
                  <p className="text-xl font-bold text-ink font-display">
                    {booking.currency_code} {portalTotal(booking).toLocaleString()}
                  </p>
                </div>
              </div>
              {booking.paid_back?.length ? (
                <div className="pt-3 mt-3 border-t border-surface-border">
                  <PaidBackList lines={booking.paid_back} currency={booking.currency_code} />
                </div>
              ) : null}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

// ─── Reusable Components ───────────────────────────────────────────────────

function SectionCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface rounded-ui border border-surface-border shadow-card overflow-hidden"
    >
      <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-surface-border bg-bg/50">
        <div className="w-8 h-8 rounded-ui bg-primary-muted flex items-center justify-center">{icon}</div>
        <h2 className="font-bold text-ink font-display text-sm">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </motion.section>
  );
}

function LocationRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5 p-3 rounded-ui bg-bg/50 border border-surface-border-subtle">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-2xs font-bold uppercase tracking-wider text-ink-muted mb-0.5">{label}</p>
        <p className="text-sm text-ink font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

function ScheduleBlock({
  label,
  date,
  time,
  icon,
}: {
  label: string;
  date: string;
  time: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="p-4 rounded-ui bg-bg/50 border border-surface-border-subtle">
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <p className="text-2xs font-bold uppercase tracking-wider text-ink-muted">{label}</p>
      </div>
      <p className="font-bold text-ink font-display text-sm">{date}</p>
      <p className="text-xs text-ink-muted mt-0.5 inline-flex items-center gap-1">
        <Clock size={12} weight="bold" />
        {time}
      </p>
    </div>
  );
}

function PriceRow({
  label,
  value,
  currency,
  muted = false,
  minus = false,
}: {
  label: string;
  value: number | string | null | undefined;
  currency?: string;
  muted?: boolean;
  /** Taken off the price (a discount): shown as − KES 2,000. */
  minus?: boolean;
}) {
  const numValue = Number(value || 0);
  return (
    <div className="flex items-center justify-between">
      <p className={`text-sm ${muted ? "text-ink-muted" : "text-ink"}`}>{label}</p>
      <p className={`text-sm font-medium ${muted ? "text-ink-muted" : "text-ink font-semibold"}`}>
        {minus ? "− " : ""}
        {currency || "KES"} {numValue.toLocaleString()}
      </p>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "TBD";
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "TBD";
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatServiceType(type: string): string {
  const map: Record<string, string> = {
    selfdrive: "Self Drive",
    airport_transfer: "Airport Transfer",
    wedding: "Wedding Chauffeur",
    pro_driver: "Professional Driver",
    chauffeur_hourly: "Hourly Chauffeur",
    corporate: "Corporate Rental",
    city_excursion: "City Excursion",
    chauffeur_taxi: "Taxi Service",
    route_stops_service: "Multi-Stop Route",
  };
  return map[type] || type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
