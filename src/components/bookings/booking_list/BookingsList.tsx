// src/components/bookings/booking_list/BookingsList.tsx
"use client";

import { CircleNotch as Loader2 } from "@phosphor-icons/react/ssr";
import BookingsToolbar from "./BookingsToolbar";
import BookingsListMobile from "./BookingsListMobile";
import BookingsListDesktop from "./BookingsListDesktop";
import type { BookingsListProps } from "./types";
import { useIsPhone } from "@/hooks/useIsPhone";

interface ExtendedBookingsListProps extends BookingsListProps {
  statusOptions: { label: string; value: string; count?: number }[];
  activeTab: string;
  handleTabChange: (tab: string) => void;
  /** A booking to highlight and scroll to (from a link). */
  highlightId?: number | null;
}

export default function BookingsList({
  bookingsData,
  clientMap,
  vehicleMap,
  isReferenceDataLoading,
  onExtendBooking,
  statusOptions,
  activeTab,
  handleTabChange,
  highlightId = null,
}: ExtendedBookingsListProps) {
  const {
    loading: bookingsLoading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    pageSize,
    filteredBookings,
    paginatedBookings,
    totalPages,
    upcomingCount,
    activeTripsCount,
    completedCount,
    attentionOptions,
    handleConfirm,
    handleStartTrip,
    handleCompleteTrip,
    handleCancel,
    handleNoShow,
    handleCopyContractLink,
    handleCopyInvoiceLink,
  } = bookingsData;

  const actionsCtx = {
    onExtendBooking,
    handleConfirm,
    handleStartTrip,
    handleCompleteTrip,
    handleCancel,
    handleNoShow,
    handleCopyContractLink,
    handleCopyInvoiceLink,
  };

  const loading = bookingsLoading || isReferenceDataLoading;
  // Build only the layout this screen shows (null = not known yet: both).
  const isPhone = useIsPhone();

  return (
    <div className="md:bg-[var(--color-surface)] md:rounded-ui md:border md:border-[var(--color-surface-border)] md:shadow-[var(--shadow-card)] md:overflow-hidden animate-in fade-in animate-duration-300 font-sans">
      {isPhone !== true && (
        <div className="hidden md:block">
          <BookingsToolbar
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            upcomingCount={upcomingCount}
            activeTripsCount={activeTripsCount}
            completedCount={completedCount}
            attentionOptions={attentionOptions}
          />
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading bookings...
        </div>
      ) : (
        <>
          {/* 
            ✅ Always render BookingsListMobile. 
            It has its own internal empty state that keeps the search bar 
            and filters visible even when filteredBookings.length === 0.
            Payment status is fetched internally via useBookingPayments().
          */}
          {isPhone !== false && (
            <BookingsListMobile
              bookings={filteredBookings}
              clientMap={clientMap}
              vehicleMap={vehicleMap}
              actionsCtx={actionsCtx}
              search={search}
              setSearch={setSearch}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              statusOptions={statusOptions}
              activeTab={activeTab}
              handleTabChange={handleTabChange}
              highlightId={highlightId}
            />
          )}

          {isPhone !== true && (
            <BookingsListDesktop
              bookings={paginatedBookings}
              clientMap={clientMap}
              vehicleMap={vehicleMap}
              loading={loading}
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredBookings.length}
              pageSize={pageSize}
              setCurrentPage={setCurrentPage}
              actionsCtx={actionsCtx}
              highlightId={highlightId}
            />
          )}
        </>
      )}
    </div>
  );
}
