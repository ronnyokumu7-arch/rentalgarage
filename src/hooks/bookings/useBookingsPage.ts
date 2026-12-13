// src/hooks/bookings/useBookingsPage.ts
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState } from "react";
import toast from "@/lib/notifications";
import { useBookingsList } from "@/hooks/bookings/useBookingsList";
import { useBookingsReferenceData } from "@/hooks/bookings/useBookingsReferenceData";
import { useExtendBooking } from "@/hooks/bookings/useExtendBooking";
import { bookingsApi } from "@/lib/api/bookings";
import { BookingCreate } from "@/lib/types";
import { getApiErrorMessage } from "@/lib/api-error";

export type TabMode = "list" | "calendar";

export function useBookingsPage() {
  const [activeTab, setActiveTab] = useState<TabMode>("list");

  const bookingsData = useBookingsList();
  const { clientMap, vehicleMap, isLoading: isRefDataLoading } = useBookingsReferenceData();
  
  const {
    isOpen: isExtendModalOpen,
    selectedBooking,
    isLoading: isExtending,
    openModal: openExtendModal,
    closeExtendModal,
    handleExtend,
  } = useExtendBooking(bookingsData.refetch || (() => {}));

  const handleCreateBookingFromCalendar = async (payload: {
    vehicleId: number;
    startDate: string;
    endDate: string;
    clientId: number;
  }) => {
    try {
      const pickupAt = `${payload.startDate}T00:00:00.000Z`;
      const scheduledReturnAt = `${payload.endDate}T23:59:59.000Z`;

      // Keep the legacy date fields for calendar/list consumers, but use the
      // same booking lifecycle fields as the full booking form. Pricing is
      // calculated by the backend rather than guessed from a vehicle rate.
      const bookingPayload: BookingCreate = {
        vehicle_id: payload.vehicleId,
        client_id: payload.clientId,
        start_date: pickupAt,
        end_date: scheduledReturnAt,
        service_type: "selfdrive",
        is_historical: false,
        pickup_at: pickupAt,
        scheduled_return_at: scheduledReturnAt,
        currency_code: "KES",
      };

      await bookingsApi.create(bookingPayload);
      toast.success(APP_MESSAGES.toastBookingCreatedSuccessfullyFromCalendar);

      // Refresh the list to update the Gantt chart immediately
      if (bookingsData.refetch) {
        await bookingsData.refetch();
      }
    } catch (error: any) {
      const serverMessage = getApiErrorMessage(error, "Unable to reach the server. Please try again.");
      console.error("Booking creation failed:", serverMessage);
      if (!error.response?.data?.message) toast.error(serverMessage);
      throw error;
    }
  };

  return {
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
  };
}
