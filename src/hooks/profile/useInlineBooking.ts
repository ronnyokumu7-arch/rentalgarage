import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { confirmAction } from "@/lib/utils/confirmAction";
import { canBeBooked } from "@/lib/bookings/onTime";
// src/hooks/profile/useInlineBooking.ts
import { useState, useEffect } from "react";
import { bookingsApi } from "@/lib/api/bookings";
import { clientsApi } from "@/lib/api/clients";
import { vehiclesApi } from "@/lib/api/vehicles";
import { contractsApi } from "@/lib/api/contracts";
import { invoicesApi } from "@/lib/api/invoices";
import { getContractShareUrl, getInvoiceShareUrl } from "@/lib/public-links";
import type { Booking, Client, Vehicle, Contract } from "@/lib/types";
import toast from "@/lib/notifications";

const withOriginalTime = (date: string, original?: string | null) => {
  const originalDate = original ? new Date(original) : null;
  if (!originalDate || Number.isNaN(originalDate.getTime())) {
    return new Date(`${date}T00:00`).toISOString();
  }

  const [year, month, day] = date.split("-").map(Number);
  const localDate = new Date(
    year,
    month - 1,
    day,
    originalDate.getHours(),
    originalDate.getMinutes(),
    originalDate.getSeconds(),
    originalDate.getMilliseconds()
  );
  return localDate.toISOString();
};

export function useInlineBooking(booking: Booking) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const [client, setClient] = useState<Client | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [contract, setContract] = useState<Contract | null>(booking.contract || null);
  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);

  const [formData, setFormData] = useState({
    destination: booking.destination || "",
    pickup_location: booking.pickup_location || "",
    return_location: booking.return_location || "",
    start_date: booking.start_date ? booking.start_date.split("T")[0] : "",
    end_date: booking.end_date ? booking.end_date.split("T")[0] : "",
    daily_rate: Number(booking.daily_rate) || 0,
    total_amount: Number(booking.total_amount) || 0,
    vehicle_id: booking.vehicle_id,
  });

  // ✅ FIX: Added booking.vehicle_id to dependencies
  useEffect(() => {
    if (booking.client_id) clientsApi.get(booking.client_id).then(setClient).catch(console.error);
    if (booking.vehicle_id) vehiclesApi.get(booking.vehicle_id).then(setVehicle).catch(console.error);

    if (!booking.contract) {
      contractsApi
        .list({ booking_id: booking.id })
        .then((data) => {
          if (data && data.length > 0) setContract(data[0]);
        })
        .catch(console.error);
    }
  }, [booking.id, booking.vehicle_id]);

  useEffect(() => {
    if (isEditing) {
      vehiclesApi
        .list({ include_archived: false })
        .then((data) => {
          const current = data.find((v) => v.id === booking.vehicle_id);
          const others = data.filter((v) => canBeBooked(v) && v.id !== booking.vehicle_id);
          setAvailableVehicles([current, ...others].filter(Boolean) as Vehicle[]);
        })
        .catch(console.error);
    }
  }, [isEditing, booking.vehicle_id]);

  useEffect(() => {
    if (formData.start_date && formData.end_date && formData.daily_rate > 0) {
      const start = new Date(formData.start_date);
      const end = new Date(formData.end_date);
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

      if (diffDays > 0) {
        const newTotal = formData.daily_rate * diffDays;
        if (Math.abs(formData.total_amount - newTotal) > 0.01) {
          setFormData((prev) => ({ ...prev, total_amount: newTotal }));
        }
      }
    }
  }, [formData.start_date, formData.end_date, formData.daily_rate]);

  const handleVehicleChange = (newVehicleId: number) => {
    const newVehicle = availableVehicles.find((v) => v.id === newVehicleId);
    if (newVehicle) {
      setVehicle(newVehicle);
      setFormData((prev) => ({
        ...prev,
        vehicle_id: newVehicleId,
        daily_rate: Number(newVehicle.daily_rate),
      }));
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await bookingsApi.update(booking.id, {
        destination: formData.destination || null,
        pickup_location: formData.pickup_location || null,
        return_location: formData.return_location || null,
        // The inline editor exposes dates only; preserve the existing times while
        // moving both canonical timestamps to the selected calendar dates.
        start_date: withOriginalTime(formData.start_date, booking.start_date),
        end_date: withOriginalTime(formData.end_date, booking.end_date),
        pickup_at: withOriginalTime(formData.start_date, booking.pickup_at),
        scheduled_return_at: withOriginalTime(formData.end_date, booking.scheduled_return_at),
        daily_rate: formData.daily_rate,
        total_amount: formData.total_amount,
        vehicle_id: formData.vehicle_id,
      });
      toast.success(APP_MESSAGES.toastBookingUpdatedSuccessfully);
      setIsEditing(false);

      // ✅ AUTO-REFRESH: notify bookings list to refetch (cross-context update)
      window.dispatchEvent(new CustomEvent("booking:updated"));
    } catch {
      toast.error(APP_MESSAGES.toastFailedToUpdateBooking);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAction = async (action: "confirm" | "activate" | "complete" | "cancel" | "no_show") => {
    if (!(await confirmAction(`Are you sure you want to ${action.replace("_", " ")} this booking?`))) return;
    setIsActionLoading(true);
    try {
      if (action === "confirm") await bookingsApi.confirm(booking.id);
      else if (action === "activate") await bookingsApi.activate(booking.id);
      else if (action === "complete") await bookingsApi.complete(booking.id);
      else if (action === "cancel") await bookingsApi.cancel(booking.id);
      else if (action === "no_show") await bookingsApi.noShow(booking.id);
      toast.success(APP_MESSAGE_TEMPLATES.bookingActionSucceeded(action));

      // ✅ AUTO-REFRESH: notify bookings list to refetch (cross-context status change)
      window.dispatchEvent(new CustomEvent("booking:updated"));
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGE_TEMPLATES.bookingActionFailed(action, true));
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSendContract = async (): Promise<string | null> => {
    if (!contract) {
      toast.error(APP_MESSAGES.contractForBookingNotFound);
      return null;
    }
    try {
      const res = await contractsApi.generateShareLink(contract.id, { skipToast: true });
      setContract((prev) => (prev ? { ...prev, status: "sent" as any, share_token: res.share_token } : null));
      toast.success(APP_MESSAGES.contractLinkCopied);

      // ✅ AUTO-REFRESH: notify contracts list (status flipped to 'sent')
      window.dispatchEvent(new CustomEvent("contract:updated"));
      return getContractShareUrl(res.share_token, res.share_url);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToGenerateContractLink);
      return null;
    }
  };

  const handleSendInvoice = async (): Promise<string | null> => {
    if (!booking.invoices?.[0]) {
      toast.error(APP_MESSAGES.toastNoInvoiceGeneratedYet);
      return null;
    }
    try {
      const res = await invoicesApi.generateShareLink(booking.invoices[0].id, { skipToast: true });
      toast.success(APP_MESSAGES.toastInvoiceLinkCopiedToClipboard);

      // ✅ AUTO-REFRESH: notify invoices list
      window.dispatchEvent(new CustomEvent("invoice:updated"));
      return getInvoiceShareUrl(res.share_token, res.share_url);
    } catch {
      toast.error(APP_MESSAGES.toastFailedToCopyInvoiceLink);
      return null;
    }
  };

  return {
    isEditing,
    setIsEditing,
    isSaving,
    isActionLoading,
    formData,
    setFormData,
    client,
    vehicle,
    contract,
    availableVehicles,
    handleSave,
    handleAction,
    handleVehicleChange,
    handleSendContract,
    handleSendInvoice,
  };
}
