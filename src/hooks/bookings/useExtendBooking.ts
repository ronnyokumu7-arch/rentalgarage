// src/hooks/bookings/useExtendBooking.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { useState } from "react";
import toast from "@/lib/notifications";
import { bookingsApi, ExtendBookingPayload } from "@/lib/api/bookings";
import type { Booking } from "@/lib/types";

export function useExtendBooking(onSuccess: () => void) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const openModal = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsOpen(true);
  };

  // ✅ RENAMED to match the destructuring in useBookingsPage.ts
  const closeExtendModal = () => {
    setIsOpen(false);
    setSelectedBooking(null);
    setIsLoading(false); // Good practice to reset loading state on close
  };

  const handleExtend = async (payload: ExtendBookingPayload) => {
    if (!selectedBooking) return;

    setIsLoading(true);
    try {
      await bookingsApi.extend(selectedBooking.id, payload);
      toast.success(APP_MESSAGES.toastBookingExtendedSuccessfully);
      
      // ✅ This now correctly calls the renamed function
      closeExtendModal();
      
      onSuccess(); // Trigger parent refetch
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToExtendBooking);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isOpen,
    selectedBooking,
    isLoading,
    openModal,
    closeExtendModal, // ✅ RENAMED in the return object
    handleExtend,
  };
}
