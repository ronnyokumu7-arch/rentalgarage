// src/hooks/bookings/useBookingsList.ts
"use client";

import { confirmAction } from "@/lib/utils/confirmAction";
import { useState, useEffect, useMemo, useCallback } from "react";
import { bookingsApi } from "@/lib/api/bookings";
import { contractsApi } from "@/lib/api/contracts";
import { invoicesApi } from "@/lib/api/invoices";
import type { Booking } from "@/lib/types";
import toast from "react-hot-toast";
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

  // ✅ DOC AWARENESS: powers dropdown gating (Send Quotation / Send Contract)
  const [contractBookingIds, setContractBookingIds] = useState<Set<number>>(new Set());
  const [invoiceByBooking, setInvoiceByBooking] = useState<
    Map<number, { id: number; share_token: string | null }>
  >(new Map());

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = view === "vault"
        ? await bookingsApi.listArchived()
        : await bookingsApi.list();

      setBookings(data);

      // ✅ DOC AWARENESS: fetch contracts + invoices for link generation
      try {
        const [contracts, invoices] = await Promise.all([
          contractsApi.list(),
          invoicesApi.list({ page: 1, page_size: 200 }),
        ]);

        setContractBookingIds(
          new Set((contracts ?? []).map((c: any) => c.booking_id).filter((id: any): id is number => id !== null)),
        );

        const invMap = new Map<number, { id: number; share_token: string | null }>();

        const invoiceList = Array.isArray(invoices)
          ? invoices
          : (invoices as any)?.items || (invoices as any)?.data || [];

        invoiceList.forEach((inv: any) => {
          if (!inv.booking_id) return;

          if (!invMap.has(inv.booking_id)) {
            invMap.set(inv.booking_id, {
              id: inv.id,
              share_token: inv.share_token ?? null,
            });
          }
        });

        setInvoiceByBooking(invMap);
      } catch {
        // Non-fatal: dropdown degrades gracefully (toasts instead of links)
      }
    } catch (error: unknown) {
      console.error("Failed to fetch bookings", error);
      toast.error("Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, [view]);

  // ✅ LIVE REFRESH: focus + visibility listeners for cross-tab changes
  useLiveRefresh(fetchBookings);

  useEffect(() => {
    fetchBookings();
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
      toast.success("Booking confirmed! Contract & Invoice generated.");
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to confirm booking"));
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
      toast.success("Trip started! Vehicle marked as rented.");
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
      toast.success("Trip started (Handover bypassed)!");
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to start trip"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCompleteTrip = async (bookingId: number) => {
    setActionLoadingId(bookingId);
    try {
      await bookingsApi.complete(bookingId);
      toast.success("Trip completed & booking finalized!");
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to complete trip"));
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
      toast.success("Booking cancelled");
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to cancel booking"));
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
      toast.success("Booking marked as No-Show");
      await fetchBookings();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to mark as No-Show"));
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
        toast.error("No contract found for this booking.");
        setOpenDropdownId(null);
        return;
      }

      const contract = contractsData[0];

      let shareUrl = "";

      if (contract.share_token) {
        shareUrl = `${window.location.origin}/contracts/view/${contract.share_token}`;
      } else {
        toast.loading("Generating share link...", { duration: 1000 });
        const res = await contractsApi.generateShareLink(contract.id);
        shareUrl = `${window.location.origin}/contracts/view/${res.share_token}`;
      }

      await navigator.clipboard.writeText(shareUrl);
      toast.success("Contract link copied to clipboard!");
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to copy contract link"));
    } finally {
      setOpenDropdownId(null);
    }
  };

  const handleCopyQuotationLink = async (bookingId: number) => {
    try {
      const entry = invoiceByBooking.get(bookingId);
      if (!entry) {
        toast.error("No quotation generated for this booking yet.");
        return;
      }

      let token = entry.share_token;
      if (!token) {
        toast.loading("Generating share link...", { duration: 800 });
        const res = await invoicesApi.generateShareLink(entry.id);
        token = res.share_token;
      }

      await navigator.clipboard.writeText(`${window.location.origin}/invoice/${token}`);
      toast.success("Quotation link copied to clipboard!");
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to copy quotation link"));
    } finally {
      setOpenDropdownId(null);
    }
  };

  const hasContract = useCallback(
    (bookingId: number) => contractBookingIds.has(bookingId),
    [contractBookingIds],
  );
  const hasQuotation = useCallback(
    (bookingId: number) => invoiceByBooking.has(bookingId),
    [invoiceByBooking],
  );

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
    invoiceByBooking, // Kept for quotation link generation
    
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
    handleCopyQuotationLink,
    hasContract,
    hasQuotation,
    refetch: fetchBookings,
  };
}
