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
import { endsEarly } from "@/lib/bookings/earlyEnd";
import { sortBookingsForList } from "@/lib/bookings/listOrder";
import toast from "@/lib/notifications";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { useRememberedList } from "@/hooks/useRememberedList";
import { recallPage } from "@/lib/page-memory";
import { phoneMatches } from "@/lib/phone";
import { copyText } from "@/lib/utils/clipboard";
import { lateReturns, missedPickups } from "@/lib/attention/rules";
import { isUnconfirmed } from "@/lib/bookings/onTime";
import { useOwedRefunds } from "@/hooks/dashboard/useOwedRefunds";

export type ViewMode = "active" | "vault";

const pageSize = 10;

const getErrorMessage = (error: unknown, fallback: string) => {
  const err = error as { response?: { data?: { detail?: string } } };
  return err.response?.data?.detail || fallback;
};

export function useBookingsList() {
  const [view, setView] = useState<ViewMode>("active");
  // Remembered between visits: coming back shows the last list at once.
  const { items: bookings, setItems: setBookings, isRemembered } = useRememberedList<Booking>(`bookings:${view}`);
  const [loading, setLoading] = useState(() => recallPage("bookings:active") === undefined);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const [pendingBypassBookingId, setPendingBypassBookingId] = useState<number | null>(null);
  // Complete Trip well before the expected return opens End early (reason required).
  const [endEarlyBookingId, setEndEarlyBookingId] = useState<number | null>(null);

  // ✅ FIX: Added 'silent' parameter.
  // If true, we update the data but DO NOT trigger the global loading spinner.
  const fetchBookings = useCallback(
    async (silent = false) => {
      // Something already on screen (remembered) → refresh quietly.
      const loud = !silent && !isRemembered();
      if (loud) setLoading(true);
      try {
        const data = view === "vault" ? await bookingsApi.listArchived() : await bookingsApi.list();

        setBookings(data);
      } catch (error: unknown) {
        console.error("Failed to fetch bookings", error);
        // Only show error toasts on manual fetches, not silent background polls
        if (loud) {
          toast.error(APP_MESSAGES.bookingsLoadFailed);
        }
      } finally {
        if (loud) setLoading(false);
      }
    },
    [view, isRemembered, setBookings]
  );

  // Re-reads quietly when bookings change anywhere.
  useLiveRefresh(fetchBookings, true, ["bookings"]);

  // 1. Initial Load & View Changes (LOUD)
  useLoadOnChange(fetchBookings);

  // 2. Custom Event Listeners (SILENT)
  // When a modal creates/updates a booking, refresh silently.
  useEffect(() => {
    const handleBookingObserved = () => fetchBookings(true);
    window.addEventListener("booking:created", handleBookingObserved);
    window.addEventListener("booking:updated", handleBookingObserved);

    return () => {
      window.removeEventListener("booking:created", handleBookingObserved);
      window.removeEventListener("booking:updated", handleBookingObserved);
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

  // ... (Keep all your useMemo counts and filteredBookings logic exactly as is) ...
  const activeCount = useMemo(() => bookings.filter((b) => !b.is_archived).length, [bookings]);
  const vaultCount = useMemo(() => bookings.filter((b) => b.is_archived).length, [bookings]);
  const upcomingCount = useMemo(
    () => bookings.filter((b) => !b.is_archived && (b.status === "pending" || b.status === "confirmed")).length,
    [bookings]
  );
  const activeTripsCount = useMemo(
    () => bookings.filter((b) => !b.is_archived && b.status === "active").length,
    [bookings]
  );
  const completedCount = useMemo(
    () => bookings.filter((b) => !b.is_archived && b.status === "completed").length,
    [bookings]
  );

  // Needs Attention groups (same rules as the Dashboard): "late", "not_started" and "refund_owed".
  const { refunds } = useOwedRefunds();
  const lateIds = useMemo(() => new Set(lateReturns(bookings).map((b) => b.id)), [bookings]);
  const pickupIds = useMemo(() => new Set(missedPickups(bookings).map((b) => b.id)), [bookings]);
  const unconfirmedIds = useMemo(() => new Set(bookings.filter((b) => isUnconfirmed(b)).map((b) => b.id)), [bookings]);
  const refundIds = useMemo(() => new Set(refunds.map((r) => r.booking_id)), [refunds]);
  const attentionOptions = useMemo(
    () =>
      [
        { label: "Late return", value: "late", count: lateIds.size },
        { label: "Not started", value: "not_started", count: pickupIds.size },
        { label: "Unconfirmed", value: "unconfirmed", count: unconfirmedIds.size },
        { label: "Refund owed", value: "refund_owed", count: refundIds.size },
      ].filter((o) => o.count > 0 || statusFilter === o.value),
    [lateIds, pickupIds, unconfirmedIds, refundIds, statusFilter]
  );

  const filteredBookings = useMemo(() => {
    let result = bookings;
    if (view === "active") {
      result = result.filter((b) => !b.is_archived);
    } else {
      result = result.filter((b) => b.is_archived);
    }
    if (statusFilter === "late") {
      result = result.filter((b) => lateIds.has(b.id));
    } else if (statusFilter === "not_started") {
      result = result.filter((b) => pickupIds.has(b.id));
    } else if (statusFilter === "unconfirmed") {
      result = result.filter((b) => unconfirmedIds.has(b.id));
    } else if (statusFilter === "refund_owed") {
      result = result.filter((b) => refundIds.has(b.id));
    } else if (statusFilter) {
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
          phoneMatches(b.client_phone, q) ||
          client?.full_name?.toLowerCase().includes(q) ||
          phoneMatches(client?.phone, q) ||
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
    return sortBookingsForList(result);
  }, [bookings, view, statusFilter, search, lateIds, pickupIds, unconfirmedIds, refundIds]);

  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, view]);

  // ... (Keep all your handlers: handleConfirm, handleStartTrip, etc. exactly as is) ...
  // Note: In your action handlers (like handleConfirm), you can keep calling
  // fetchBookings() without arguments (or false) because the user just clicked
  // a button and expects a brief loading state on that specific row/action.

  const handleConfirm = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await bookingsApi.confirm(bookingId);
      toast.success(APP_MESSAGES.toastBookingConfirmedSuccessfully);
      await fetchBookings(); // Manual action -> Loud is okay here
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToConfirmBooking));
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  // ... (Rest of your handlers: handleStartTrip, handleCompleteTrip, handleCancel, etc.) ...

  return {
    bookings,
    loading,
    view,
    setView,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    attentionOptions,
    currentPage,
    setCurrentPage,
    pageSize,
    filteredBookings,
    paginatedBookings,
    totalPages,
    activeCount,
    vaultCount,
    upcomingCount,
    activeTripsCount,
    completedCount,
    actionLoadingId,
    openDropdownId,
    setOpenDropdownId,
    pendingBypassBookingId,
    setPendingBypassBookingId,
    endEarlyBookingId,
    setEndEarlyBookingId,
    handleConfirmBypassAndStart: async (id: number) => {
      setActionLoadingId(id);
      setPendingBypassBookingId(null);
      try {
        await bookingsApi.activate(id, { bypass_handover: true });
        toast.success(APP_MESSAGES.tripStartedWithHandoverBypass);
        await fetchBookings(true);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToStartTrip));
      } finally {
        setActionLoadingId(null);
      }
    },
    handleConfirm,
    handleStartTrip: async (id: number) => {
      setActionLoadingId(id);
      try {
        await bookingsApi.activate(id);
        toast.success(APP_MESSAGES.toastTripStartedVehicleMarkedAsRented);
        await fetchBookings(true);
      } catch (error: unknown) {
        const msg = getErrorMessage(error, "Failed to start trip");
        if (msg.toLowerCase().includes("handover")) {
          setPendingBypassBookingId(id);
        } else {
          toast.error(msg);
        }
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    handleCompleteTrip: async (id: number) => {
      const booking = bookings.find((b) => b.id === id);
      if (booking && endsEarly(booking)) {
        setOpenDropdownId(null);
        setEndEarlyBookingId(id);
        return;
      }
      setActionLoadingId(id);
      try {
        await bookingsApi.complete(id);
        toast.success(APP_MESSAGES.toastTripCompletedBookingFinalized);
        await fetchBookings(true);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCompleteTrip));
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    handleCancel: async (id: number) => {
      if (!(await confirmAction("Are you sure you want to cancel this booking?"))) return;
      setActionLoadingId(id);
      try {
        await bookingsApi.cancel(id, { reason: "agency_cancelled" });
        toast.success(APP_MESSAGES.bookingCancelled);
        await fetchBookings(true);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCancelBooking));
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    handleNoShow: async (id: number) => {
      if (!(await confirmAction("Mark this booking as a No-Show?"))) return;
      setActionLoadingId(id);
      try {
        await bookingsApi.cancel(id, { reason: "no_show" });
        toast.success(APP_MESSAGES.toastBookingMarkedAsNoShow);
        await fetchBookings(true);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToMarkAsNoShow));
      } finally {
        setActionLoadingId(null);
        setOpenDropdownId(null);
      }
    },
    handleCopyContractLink: async (id: number) => {
      try {
        toast.loading("Fetching contract...", { duration: 1000 });
        const contractsData = await contractsApi.list({ booking_id: id });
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
        await copyText(shareUrl);
        toast.success(APP_MESSAGES.contractLinkCopied);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCopyContractLink));
      } finally {
        setOpenDropdownId(null);
      }
    },
    handleCopyInvoiceLink: async (id: number) => {
      try {
        toast.loading("Preparing invoice link...", { duration: 1000 });
        const invoices = await invoicesApi.list({ booking_id: id, page_size: 200 });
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
        await copyText(getInvoiceShareUrl(share.share_token, share.share_url));
        toast.success(APP_MESSAGES.invoiceLinkCopied);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, APP_MESSAGES.toastFailedToCopyInvoiceLink));
      } finally {
        setOpenDropdownId(null);
      }
    },
    refetch: () => fetchBookings(true), // After an action: re-read quietly (no spinner, list and scroll stay).
  };
}
