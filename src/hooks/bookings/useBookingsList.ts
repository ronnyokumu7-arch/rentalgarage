// src/hooks/bookings/useBookingsList.ts
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useState, useEffect, useMemo, useCallback } from "react";
import { bookingsApi } from "@/lib/api/bookings";
import { contractsApi } from "@/lib/api/contracts";
import { invoicesApi } from "@/lib/api/invoices";
import { getContractShareUrl, getInvoiceShareUrl } from "@/lib/public-links";
import type { Booking } from "@/lib/types";
import toast from "@/lib/notifications";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export type ViewMode = "active" | "vault";

// ✅ MODEL A: Desktop gets 10 rows. Mobile consumes the un-sliced filteredBookings.
const pageSize = 10;

const getErrorMessage = (error: unknown, fallback: string) => {
  const err = error as { response?: { data?: { detail?: string } } };
  return err.response?.data?.detail || fallback;
};

export function useBookingsList() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>("active");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  // ✅ NEW: State to control the "Safe Passage" bypass modal
  const [pendingBypassBookingId, setPendingBypassBookingId] = useState<number | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = view === "vault"
        ? await bookingsApi.listArchived()
        : await bookingsApi.list();

      setBookings(data);
    } catch (error: unknown) {
      console.error("Failed to fetch bookings", error);
      toast.error(APP_MESSAGES.bookingsLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [view]);

  // ✅ LIVE REFRESH: focus + visibility listeners for cross-tab changes
  useLiveRefresh(fetchBookings);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // The backend may complete an overdue trip without a user action. Poll
  // while this list is mounted so the booking table and calendar converge
  // without requiring a manual refresh.
  useEffect(() => {
    const intervalId = window.setInterval(fetchBookings, 60_000);
    return () => window.clearInterval(intervalId);
  }, [fetchBookings]);

  // ✅ AUTO-REFRESH: listen for booking creation from modals
  useEffect(() => {
    const handleBookingObserved = () => fetchBookings();
    window.addEventListener('booking:created', handleBookingObserved);
    window.addEventListener('booking:updated', handleBookingObserved);

    return () => {
      window.removeEventListener('booking:created', handleBookingObserved);
      window.removeEventListener('booking:updated', handleBookingObserved);
    };
  }, [fetchBookings]);

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdownId(null);

    if (openDropdownId !== null) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }

    return undefined;
  }, [openDropdownId]);

  const activeCount = useMemo(
    () => bookings.filter((b) => !b.is_archived).length,
    [bookings],
  );

  const vaultCount = useMemo(
    () => bookings.filter((b) => b.is_archived).length,
    [bookings],
  );

  const upcomingCount = useMemo(
    () => bookings.filter((b) => !b.is_archived && (b.status === "pending" || b.status === "confirmed")).length,
    [bookings],
  );

  const activeTripsCount = useMemo(
    () => bookings.filter((b) => !b.is_archived && b.status === "active").length,
    [bookings],
  );

  const completedCount = useMemo(
    () => bookings.filter((b) => !b.is_archived && b.status === "completed").length,
    [bookings],
  );

  // ✅ SINGLE SOURCE OF TRUTH: view → status → search → sort, all in one pass.
  const filteredBookings = useMemo(() => {
    let result = bookings;

    if (view === "active") {
      result = result.filter((b) => !b.is_archived);
    } else {
      result = result.filter((b) => b.is_archived);
    }

    if (statusFilter) {
      result = result.filter((b) => b.status === statusFilter);
    }

    if (search) {
      const q = search.toLowerCase();

      result = result.filter((b) => {
        const client = b.client as any;
        const vehicle = b.vehicle as any;

        return (
          b.booking_number?.toLowerCase().includes(q) ||
          b.id.toString().includes(q) ||
          b.destination?.toLowerCase().includes(q) ||
          b.pickup_location?.toLowerCase().includes(q) ||
          b.return_location?.toLowerCase().includes(q) ||
          b.client_name?.toLowerCase().includes(q) ||
          b.client_phone?.toLowerCase().includes(q) ||
          client?.full_name?.toLowerCase().includes(q) ||
          client?.phone?.toLowerCase().includes(q) ||
          client?.email?.toLowerCase().includes(q) ||
          client?.id_number?.toLowerCase().includes(q) ||
          client?.dl_number?.toLowerCase().includes(q) ||
          b.vehicle_name?.toLowerCase().includes(q) ||
          b.vehicle_plate?.toLowerCase().includes(q) ||
          vehicle?.make?.toLowerCase().includes(q) ||
          vehicle?.model?.toLowerCase().includes(q) ||
          vehicle?.plate_number?.toLowerCase().includes(q)
        );
      });
    }

    return [...result].sort((a, b) => {
      const aT = new Date(a.created_at).getTime() || 0;
      const bT = new Date(b.created_at).getTime() || 0;
      return bT - aT || b.id - a.id;
    });
  }, [bookings, view, statusFilter, search]);

  // ✅ Desktop slicing (mobile ignores this and uses filteredBookings directly).
  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage]);

  // ✅ Guard against 0/0 on empty results.
  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, view]);

  const handleConfirm = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await bookingsApi.confirm(bookingId);
      toast.success(APP_MESSAGES.toastBookingConfirmedSuccessfully);
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToConfirmBooking));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  // ✅ UPDATED: handleStartTrip now catches the specific handover error
  const handleStartTrip = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await bookingsApi.activate(bookingId);
      toast.success(APP_MESSAGES.toastTripStartedVehicleMarkedAsRented);
      await fetchBookings();
    } catch (error: unknown) {
      const msg = getErrorMessage(error, "Failed to start trip");
      
      // ✅ Check if the backend rejected due to unsigned handover
      if (msg.toLowerCase().includes("handover")) {
        setPendingBypassBookingId(bookingId); // Trigger the Safe Passage modal
      } else {
        toast.error(msg);
      }
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  // ✅ NEW: Function called when user confirms the bypass in the modal
  const handleConfirmBypassAndStart = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    setPendingBypassBookingId(null); // Close modal immediately
    
    try {
      // ✅ Pass the bypass flag to the API
      await bookingsApi.activate(bookingId, { bypass_handover: true });
      toast.success(APP_MESSAGES.tripStartedWithHandoverBypass);
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToStartTrip));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCompleteTrip = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await bookingsApi.complete(bookingId);
      toast.success(APP_MESSAGES.toastTripCompletedBookingFinalized);
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCompleteTrip));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleCancel = async (bookingId: number) => {
    if (!confirmAction("Are you sure you want to cancel this booking?")) return;

    setActionLoadingId(bookingId);
    try {
      await bookingsApi.cancel(bookingId, { reason: "agency_cancelled" });
      toast.success(APP_MESSAGES.bookingCancelled);
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCancelBooking));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleNoShow = async (bookingId: number) => {
    if (!confirmAction("Mark this booking as a No-Show?")) return;

    setActionLoadingId(bookingId);
    try {
      await bookingsApi.cancel(bookingId, { reason: "no_show" });
      toast.success(APP_MESSAGES.toastBookingMarkedAsNoShow);
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToMarkAsNoShow));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleCopyContractLink = async (bookingId: number) => {
    try {
      toast.loading("Fetching contract...", { duration: 1000 });

      const contractsData = await contractsApi.list({ booking_id: bookingId });

      if (!contractsData || contractsData.length === 0) {
        toast.error(APP_MESSAGES.contractForBookingNotFound);
        setOpenDropdownId(null);
        return;
      }

      const contract = contractsData[0];

      let shareUrl = "";

      if (contract.share_token) {
        shareUrl = getContractShareUrl(contract.share_token);
      } else {
        toast.loading("Generating share link...", { duration: 1000 });
        const res = await contractsApi.generateShareLink(contract.id, { skipToast: true });
        shareUrl = getContractShareUrl(res.share_token, res.share_url);
      }

      await navigator.clipboard.writeText(shareUrl);
      toast.success(APP_MESSAGES.contractLinkCopied);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCopyContractLink));
    } finally {
      setOpenDropdownId(null);
    }
  };

  const handleCopyInvoiceLink = async (bookingId: number) => {
    try {
      toast.loading("Preparing invoice link...", { duration: 1000 });

      const invoices = await invoicesApi.list({ booking_id: bookingId, page_size: 200 });
      const invoice = invoices
        .filter((candidate) => candidate.doc_type === "invoice" && candidate.status !== "void")
        .sort((a, b) => {
          const bookingInvoicePriority = Number(b.invoice_kind === "booking") - Number(a.invoice_kind === "booking");
          return bookingInvoicePriority || new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        })[0];

      if (!invoice) {
        toast.error(APP_MESSAGES.toastNoInvoiceGeneratedYet);
        return;
      }

      const share = await invoicesApi.generateShareLink(invoice.id, { skipToast: true });
      await navigator.clipboard.writeText(getInvoiceShareUrl(share.share_token, share.share_url));
      toast.success(APP_MESSAGES.invoiceLinkCopied);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCopyInvoiceLink));
    } finally {
      setOpenDropdownId(null);
    }
  };

  return {
    bookings,
    loading,
    view,
    setView,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    pageSize,
    filteredBookings,    // ✅ full filtered list → mobile + dropdown counts
    paginatedBookings,   // ✅ sliced to 10 → desktop table
    totalPages,
    activeCount,
    vaultCount,
    upcomingCount,
    activeTripsCount,
    completedCount,
    actionLoadingId,
    openDropdownId,
    setOpenDropdownId,
    
    // ✅ NEW: Expose modal state and bypass function to the UI
    pendingBypassBookingId,
    setPendingBypassBookingId,
    handleConfirmBypassAndStart,
    
    handleConfirm,
    handleStartTrip,
    handleCompleteTrip,
    handleCancel,
    handleNoShow,
    handleCopyContractLink,
    handleCopyInvoiceLink,
    refetch: fetchBookings,
  };
}
