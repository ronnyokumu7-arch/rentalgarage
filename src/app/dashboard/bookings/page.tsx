// src/app/dashboard/bookings/page.tsx
"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Rows as LayoutList, CalendarDots as CalendarDays } from "@phosphor-icons/react/ssr";
import BookingsList from "@/components/bookings/BookingsList";
import ExtendBookingModal from "@/components/bookings/ExtendBookingModal";
import HandoverBypassModal from "@/components/bookings/HandoverBypassModal"; // ✅ NEW
import EndTripEarlyModal from "@/components/bookings/EndTripEarlyModal";
import FleetTimelineCalendar from "@/components/bookings/FleetTimelineCalendar";
import { Booking } from "@/lib/types";
import { useBookingsPage, TabMode } from "@/hooks/bookings/useBookingsPage";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import MobileFloatingSegment from "@/components/ui/MobileFloatingSegment";
import { useSetPageHeader } from "@/context/page-header-context";
import PageHeader from "@/components/ui/PageHeader";
import { useFocusFromUrl } from "@/hooks/useFocusFromUrl";
import { useStatusFromUrl } from "@/hooks/useStatusFromUrl";

const TABS = [
  { id: "list", label: "Reservations", icon: LayoutList },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
];

const VALID_TABS = new Set<TabMode>(["list", "calendar"]);

export default function BookingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    activeTab,
    setActiveTab,
    bookingsData,
    clientMap,
    vehicleMap,
    isRefDataLoading,
    isExtendModalOpen,
    selectedBooking,
    isExtending,
    openExtendModal,
    closeExtendModal,
    handleExtend,
    handleCreateBookingFromCalendar,
  } = useBookingsPage();

  // ✅ NEW: Extract bypass modal state from the hook
  const {
    pendingBypassBookingId,
    setPendingBypassBookingId,
    handleConfirmBypassAndStart,
    actionLoadingId,
    endEarlyBookingId,
    setEndEarlyBookingId,
    refetch: refetchBookings,
  } = bookingsData;

  // A booking linked from Recent Activity (?booking=ID): open its page, highlight it.
  const focusId = useFocusFromUrl({
    param: "booking",
    items: bookingsData.filteredBookings,
    loading: bookingsData.loading || isRefDataLoading,
    pageSize: bookingsData.pageSize,
    setCurrentPage: bookingsData.setCurrentPage,
    filtersKey: `${bookingsData.search}|${bookingsData.statusFilter}|${bookingsData.view}`,
  });

  const endEarlyBooking = useMemo(
    () => bookingsData.bookings.find((b) => b.id === endEarlyBookingId) ?? null,
    [endEarlyBookingId, bookingsData.bookings]
  );

  // ✅ NEW: Find the actual booking object for the modal
  const bypassBooking = useMemo(() => {
    if (!pendingBypassBookingId) return null;
    return bookingsData.bookings.find((b) => b.id === pendingBypassBookingId) || null;
  }, [pendingBypassBookingId, bookingsData.bookings]);

  useEffect(() => {
    const t = searchParams.get("tab") as TabMode | null;
    if (t && VALID_TABS.has(t) && t !== activeTab) {
      setActiveTab(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleTabChange = (tabId: string) => {
    if (!VALID_TABS.has(tabId as TabMode)) return;
    const next = tabId as TabMode;
    if (next === activeTab) return;
    setActiveTab(next);
    router.push(`/dashboard/bookings?tab=${next}`, { scroll: false });
  };

  const currentTabInfo = useMemo(() => {
    return activeTab === "list"
      ? {
          title: "Manage Bookings",
          mobileTitle: "Bookings",
          description: "Create new reservations, manage bookings, and handle extensions.",
          icon: <LayoutList size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
        }
      : {
          title: "Fleet Timeline Calendar",
          mobileTitle: "Calendar",
          description: "Real-time look at vehicle distribution, active reservations, and scheduling blocks.",
          icon: <CalendarDays size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
        };
  }, [activeTab]);

  useSetPageHeader(currentTabInfo.mobileTitle, currentTabInfo.description);

  // ✅ MODEL A: Derive status counts from the SINGLE filtered list.
  const statusOptions = useMemo(() => {
    const filtered = bookingsData.filteredBookings || [];
    return [
      { label: "Pending", value: "pending", count: filtered.filter((b) => b.status === "pending").length },
      { label: "Confirmed", value: "confirmed", count: filtered.filter((b) => b.status === "confirmed").length },
      { label: "Active", value: "active", count: filtered.filter((b) => b.status === "active").length },
      { label: "Completed", value: "completed", count: filtered.filter((b) => b.status === "completed").length },
      { label: "Cancelled", value: "cancelled", count: filtered.filter((b) => b.status === "cancelled").length },
      { label: "No Show", value: "no_show", count: filtered.filter((b) => (b.status as string) === "no_show").length },
      {
        label: "Awaiting Mileage",
        value: "awaiting_mileage",
        count: filtered.filter((b) => (b.status as string) === "awaiting_mileage").length,
      },
      // Needs Attention groups (Dashboard "See all" opens these via ?status=).
      ...bookingsData.attentionOptions,
    ];
  }, [bookingsData.filteredBookings, bookingsData.attentionOptions]);
  useStatusFromUrl(bookingsData.setStatusFilter, ["late", "refund_owed"]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        className="hidden sm:block"
        title={currentTabInfo.title}
        subtitle={currentTabInfo.description}
        icon={currentTabInfo.icon}
        actionsFrom="md"
      >
        <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />
      </PageHeader>

      {activeTab === "list" ? (
        <>
          <div className="md:hidden">
            <BookingsList
              bookingsData={bookingsData}
              clientMap={clientMap}
              vehicleMap={vehicleMap}
              isReferenceDataLoading={isRefDataLoading}
              onExtendBooking={openExtendModal}
              statusOptions={statusOptions}
              activeTab={activeTab}
              handleTabChange={handleTabChange}
              highlightId={focusId}
            />
          </div>
          <div className="hidden md:block bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in animate-duration-300">
            <BookingsList
              bookingsData={bookingsData}
              clientMap={clientMap}
              vehicleMap={vehicleMap}
              isReferenceDataLoading={isRefDataLoading}
              onExtendBooking={openExtendModal}
              statusOptions={statusOptions}
              activeTab={activeTab}
              handleTabChange={handleTabChange}
              highlightId={focusId}
            />
          </div>
        </>
      ) : isRefDataLoading ? (
        <div className="h-48 sm:h-64 flex items-center justify-center text-xs sm:text-sm text-[var(--color-ink-muted)] bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)]">
          Loading calendar assets...
        </div>
      ) : (
        <FleetTimelineCalendar
          bookings={bookingsData.bookings as Booking[]}
          vehicleMap={vehicleMap}
          clientMap={clientMap}
          onExtendBooking={openExtendModal}
          onCreateBooking={handleCreateBookingFromCalendar}
        />
      )}

      {activeTab === "calendar" && (
        <MobileFloatingSegment
          segments={TABS.map((t) => ({ id: t.id, label: t.label, icon: t.icon }))}
          active={activeTab}
          onChange={handleTabChange}
          toggleTarget="list"
          triggerIcon={CalendarDays}
        />
      )}

      {/* Existing Extend Modal */}
      <ExtendBookingModal
        open={isExtendModalOpen}
        onClose={closeExtendModal}
        booking={selectedBooking}
        onExtend={handleExtend}
        isLoading={isExtending}
      />

      {/* ✅ NEW: Safe Passage Bypass Modal */}
      <HandoverBypassModal
        open={!!pendingBypassBookingId}
        onClose={() => setPendingBypassBookingId(null)}
        booking={bypassBooking}
        onConfirmBypass={handleConfirmBypassAndStart}
        isLoading={actionLoadingId === pendingBypassBookingId}
      />

      {endEarlyBooking && (
        <EndTripEarlyModal
          booking={endEarlyBooking}
          onClose={() => setEndEarlyBookingId(null)}
          onEnded={() => void refetchBookings()}
        />
      )}
    </div>
  );
}
