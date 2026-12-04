// src/hooks/bookings/useBookingLifecycle.ts
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState } from "react";
import toast from "@/lib/notifications";
import { bookingsApi } from "@/lib/api/bookings";
import type { Booking } from "@/lib/types";

export function useBookingLifecycle(
  booking: Booking | null | undefined,
  onRefresh?: () => void
) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  
  // ✅ NEW: State to control the "Safe Passage" bypass modal
  const [showBypassModal, setShowBypassModal] = useState(false);

  const executeLifecycleAction = async (
    actionName: string,
    apiCall: (id: number) => Promise<any>,
    successMessage: string
  ) => {
    if (!booking) return;
    setLoadingAction(actionName);
    try {
      await apiCall(booking.id);
      toast.success(successMessage);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGE_TEMPLATES.bookingActionFailed(actionName));
    } finally {
      setLoadingAction(null);
    }
  };

  // ✅ UPDATED: activateBooking now handles the specific handover error
  const activateBooking = async () => {
    if (!booking) return;
    setLoadingAction("activate");
    try {
      await bookingsApi.activate(booking.id);
      toast.success(APP_MESSAGES.toastTripStartedBookingActivated);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || "";
      
      // ✅ Check if the backend rejected due to unsigned handover
      // We use .toLowerCase().includes("handover") because the backend's `detail` 
      // field contains the message ("...vehicle handover checklist hasn't been signed..."),
      // not the title ("Handover Checklist Not Signed").
      if (errorMessage.toLowerCase().includes("handover")) {
        setShowBypassModal(true); // Trigger the Safe Passage modal
      } else {
        toast.error(errorMessage || APP_MESSAGES.toastFailedToActivateBooking);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  // ✅ NEW: Function called when user confirms the bypass in the modal
  const confirmBypassAndActivate = async () => {
    if (!booking) return;
    setLoadingAction("activate");
    setShowBypassModal(false); // Close modal immediately
    
    try {
      // ✅ Pass the bypass flag to the API
      await bookingsApi.activate(booking.id, { bypass_handover: true });
      toast.success(APP_MESSAGES.tripStartedWithHandoverBypass);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToActivateBooking);
    } finally {
      setLoadingAction(null);
    }
  };

  const confirmBooking = () =>
    executeLifecycleAction("confirm", bookingsApi.confirm, "Booking confirmed!");

  const completeBooking = () =>
    executeLifecycleAction("complete", bookingsApi.complete, "Booking completed! Vehicle awaiting mileage update.");

  const cancelBooking = () =>
    executeLifecycleAction("cancel", bookingsApi.cancel, "Booking cancelled successfully.");

  const noShowBooking = () =>
    executeLifecycleAction("noShow", bookingsApi.noShow, "Booking marked as no-show.");

  const archiveBooking = () =>
    executeLifecycleAction("archive", bookingsApi.archive, "Booking archived.");

  const restoreBooking = () =>
    executeLifecycleAction("restore", bookingsApi.restore, "Booking restored.");

  return {
    loadingAction,
    // ✅ NEW: Expose modal state and bypass function to the UI
    showBypassModal,
    setShowBypassModal,
    confirmBypassAndActivate,
    
    confirmBooking,
    activateBooking,
    completeBooking,
    cancelBooking,
    noShowBooking,
    archiveBooking,
    restoreBooking,
  };
}
