"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "@/lib/notifications";
import { bookingsApi } from "@/lib/api/bookings";
import { quotationsApi } from "@/lib/api/invoices";
import { toLocalInput } from "@/lib/booking-detail/format";
import { clientsApi } from "@/lib/api/clients";
import { vehiclesApi } from "@/lib/api/vehicles";
import { servicesApi } from "@/lib/api/services";
import { driversApi } from "@/lib/api/drivers";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/context/auth-context";
import { useSessionDraft } from "@/hooks/useSessionDraft";
import type { Client, Vehicle, ServiceType, PricingResult, ServiceDefinition, DriverListItem } from "@/lib/types";
import { phoneMatches } from "@/lib/phone";
import { canBeBooked } from "@/lib/bookings/onTime";

/** Opened from a car's or client's page: that car/client is already chosen. */
export interface NewBookingPrefill {
  vehicleId?: number;
  clientId?: number;
  /** Booking an accepted quotation: its trip fills the form, and the new booking is linked back to it. */
  quotation?: {
    id: number;
    pickupAt: string;
    returnAt: string;
    pickupLocation?: string | null;
    returnLocation?: string | null;
    destination?: string | null;
  };
}

export function useNewBooking(prefill?: NewBookingPrefill) {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [services, setServices] = useState<ServiceDefinition[]>([]);
  const [drivers, setDrivers] = useState<DriverListItem[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [driverSearch, setDriverSearch] = useState("");

  const prefilled = {
    ...(prefill?.clientId ? { client_id: String(prefill.clientId) } : {}),
    ...(prefill?.vehicleId ? { vehicle_id: String(prefill.vehicleId) } : {}),
    ...(prefill?.quotation
      ? {
          pickup_at: toLocalInput(prefill.quotation.pickupAt),
          scheduled_return_at: toLocalInput(prefill.quotation.returnAt),
          pickup_location: prefill.quotation.pickupLocation ?? "",
          return_location: prefill.quotation.returnLocation ?? "",
          destination: prefill.quotation.destination ?? "",
        }
      : {}),
  };
  const blankForm = () => ({
    client_id: "",
    vehicle_id: "",
    driver_id: "",
    service_type: "selfdrive" as ServiceType,
    is_past_booking: false,
    historical_is_returned: false,
    pickup_at: "",
    scheduled_return_at: "",
    actual_return_at: "",
    pickup_location: "",
    return_location: "",
    destination: "",
    service_details: {} as Record<string, any>,
    toll_fees: 0,
    parking_fees: 0,
    delivery_fee: 0, // ✅ NEW: Delivery fee state
    ...prefilled,
  });
  const [formData, setFormData] = useState(blankForm);
  // A form opened from a car's or client's page starts fresh and isn't saved as the
  // general draft (otherwise that car/client would reappear in the next New Booking).
  const usesDraft = !prefill?.vehicleId && !prefill?.clientId && !prefill?.quotation;
  const bookingDraftKey =
    usesDraft && user?.id && user.tenant_id ? `rg:draft:booking:${user.tenant_id}:${user.id}` : null;
  const bookingDraft = useSessionDraft(bookingDraftKey, formData, (saved) => {
    // A saved draft never overrides the car/client this form was opened for.
    setFormData((current) => ({ ...current, ...saved, ...prefilled }));
  });
  const clearDraft = () => {
    bookingDraft.clear();
    setFormData(blankForm());
  };

  const [quote, setQuote] = useState<PricingResult | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // ✅ Load initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [c, v, s, d] = await Promise.all([
          clientsApi.list(),
          vehiclesApi.list({ page_size: 200, include_archived: true }),
          servicesApi.list(),
          driversApi.list({ include_archived: false }),
        ]);
        setClients(c);
        setVehicles(v);
        setServices(s.services);
        setDrivers(d);
      } catch {
        toast.error(APP_MESSAGES.toastFailedToLoadInitialData);
      }
    };
    fetchData();
  }, []);

  // ─── Client filtering ────────────────────────────────────────────────────
  const filteredClients = useMemo(() => {
    if (!clientSearch.trim()) return clients;
    const search = clientSearch.toLowerCase();
    return clients.filter(
      (client) =>
        client.full_name.toLowerCase().includes(search) ||
        client.id_number?.toLowerCase().includes(search) ||
        client.dl_number?.toLowerCase().includes(search) ||
        phoneMatches(client.phone, search)
    );
  }, [clients, clientSearch]);

  // ─── Vehicle filtering ──────────────────────────────────────────────────
  const filteredVehicles = useMemo(() => {
    const bookable = vehicles.filter((vehicle) => {
      if (!formData.is_past_booking) return canBeBooked(vehicle);
      if (formData.historical_is_returned) return true;
      return !vehicle.is_archived && (vehicle.status === "available" || vehicle.status === "rented");
    });
    if (!vehicleSearch.trim()) return bookable;
    const search = vehicleSearch.toLowerCase();
    return bookable.filter(
      (vehicle) =>
        vehicle.make.toLowerCase().includes(search) ||
        vehicle.model.toLowerCase().includes(search) ||
        vehicle.plate_number.toLowerCase().includes(search)
    );
  }, [vehicles, vehicleSearch, formData.is_past_booking, formData.historical_is_returned]);

  // ─── Driver filtering ────────────────────────────────────────────────────
  const filteredDrivers = useMemo(() => {
    const assignable = drivers.filter((d) => !d.is_archived && (d.status === "available" || d.status === "on_trip"));
    if (!driverSearch.trim()) return assignable;
    const search = driverSearch.toLowerCase();
    return assignable.filter(
      (driver) =>
        driver.full_name.toLowerCase().includes(search) ||
        phoneMatches(driver.phone, search) ||
        driver.id_number_masked?.toLowerCase().includes(search) ||
        driver.dl_number_masked?.toLowerCase().includes(search)
    );
  }, [drivers, driverSearch]);

  const servicesByCategory = useMemo(() => {
    const grouped: Record<string, ServiceDefinition[]> = {};
    services.forEach((svc) => {
      if (!grouped[svc.category]) grouped[svc.category] = [];
      grouped[svc.category].push(svc);
    });
    return grouped;
  }, [services]);

  // ✅ Serialize local datetime → ISO for backend
  const toISO = (localDatetime: string): string => {
    if (!localDatetime) return "";
    const d = new Date(localDatetime);
    if (isNaN(d.getTime())) return "";
    return d.toISOString();
  };

  // ✅ Debounced quote with VERBOSE error handling
  useEffect(() => {
    if (!formData.vehicle_id || !formData.pickup_at || !formData.scheduled_return_at) {
      setQuote(null);
      setQuoteError(null);
      return;
    }

    const pickupISO = toISO(formData.pickup_at);
    const returnISO = toISO(formData.scheduled_return_at);

    if (!pickupISO || !returnISO) {
      setQuote(null);
      setQuoteError(`Invalid date format — pickup: "${formData.pickup_at}", return: "${formData.scheduled_return_at}"`);
      return;
    }

    const fetchQuote = async () => {
      setQuoteLoading(true);
      setQuoteError(null);

      const payload = {
        vehicle_id: parseInt(formData.vehicle_id),
        service_type: formData.service_type,
        is_historical: formData.is_past_booking,
        actual_return_at:
          formData.is_past_booking && formData.historical_is_returned ? toISO(formData.actual_return_at) : undefined,
        pickup_at: pickupISO,
        return_at: returnISO,
        driver_id: formData.driver_id ? parseInt(formData.driver_id) : undefined,
        toll_fees: formData.toll_fees || undefined,
        parking_fees: formData.parking_fees || undefined,
        delivery_fee: formData.delivery_fee || undefined, // ✅ NEW: Send delivery fee to quote API
        service_details: Object.keys(formData.service_details).length > 0 ? formData.service_details : undefined,
      };

      try {
        const result = await bookingsApi.quote(payload);
        setQuote(result);
        setQuoteError(null);
      } catch (err: any) {
        setQuote(null);

        const status = err.response?.status;
        const data = err.response?.data;
        const detail = data?.detail;

        if (!err.response) {
          setQuoteError(`Network error: ${err.message || "Cannot reach server"}`);
        } else if (typeof data?.message === "string") {
          setQuoteError(data.message);
        } else if (typeof detail === "string") {
          setQuoteError(detail);
        } else if (Array.isArray(detail) && detail.length > 0) {
          const msgs = detail.map((d: any) => {
            const loc = d.loc ? d.loc.join(" → ") : "";
            const msg = String(d.msg || "").replace(/^Value error,?\s*/i, "");
            return loc ? `${loc}: ${msg}` : msg;
          });
          setQuoteError(msgs.join("; "));
        } else if (typeof data === "string") {
          setQuoteError(data.slice(0, 300));
        } else if (data) {
          setQuoteError(JSON.stringify(data).slice(0, 300));
        } else {
          setQuoteError(`[${status}] Unknown error — no response body`);
        }
      } finally {
        setQuoteLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchQuote, 300);
    return () => clearTimeout(timeoutId);
  }, [
    formData.vehicle_id,
    formData.service_type,
    formData.is_past_booking,
    formData.historical_is_returned,
    formData.actual_return_at,
    formData.pickup_at,
    formData.scheduled_return_at,
    formData.driver_id,
    formData.toll_fees,
    formData.parking_fees,
    formData.delivery_fee, // ✅ NEW: Trigger re-quote when delivery fee changes
    formData.service_details,
  ]);

  const updateField = (field: string, value: string | number | boolean | Record<string, any>) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // ✅ Selection lookups resolve against the FULL source arrays
  const getSelectedClient = () => clients.find((c) => c.id.toString() === formData.client_id);
  const getSelectedVehicle = () => vehicles.find((v) => v.id.toString() === formData.vehicle_id);
  const getSelectedDriver = () => drivers.find((d) => d.id.toString() === formData.driver_id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // a second tap while the first is saving
    if (!formData.client_id || !formData.vehicle_id) {
      toast.error(APP_MESSAGES.toastPleaseSelectAClientAndAVehicle);
      return;
    }
    if (!formData.pickup_at || !formData.scheduled_return_at) {
      toast.error(APP_MESSAGES.toastPleaseSelectPickupAndReturnTimes);
      return;
    }
    if (formData.is_past_booking && formData.historical_is_returned && !formData.actual_return_at) {
      toast.error(APP_MESSAGES.toastChooseActualReturnTimeForCompletedRental);
      return;
    }
    if (quoteError) {
      toast.error(APP_MESSAGE_TEMPLATES.cannotCreateBooking(quoteError));
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        client_id: Number(formData.client_id),
        vehicle_id: Number(formData.vehicle_id),
        service_type: formData.service_type,
        is_historical: formData.is_past_booking,
        actual_return_at:
          formData.is_past_booking && formData.historical_is_returned ? toISO(formData.actual_return_at) : undefined,
        pickup_at: toISO(formData.pickup_at),
        scheduled_return_at: toISO(formData.scheduled_return_at),
        pickup_location: formData.pickup_location || undefined,
        return_location: formData.return_location || undefined,
        destination: formData.destination || undefined,
        currency_code: "KES",
        toll_fees: formData.toll_fees || undefined,
        parking_fees: formData.parking_fees || undefined,
        delivery_fee: formData.delivery_fee || undefined, // ✅ NEW: Include delivery fee in create payload
        service_details: Object.keys(formData.service_details).length > 0 ? formData.service_details : undefined,
      };
      if (formData.driver_id) {
        payload.driver_id = Number(formData.driver_id);
      }

      const booking = await bookingsApi.create(payload);
      if (prefill?.quotation) {
        // Takes the quote off the Invoices page's Quotations panel. The booking
        // is made either way, so a failed link only leaves the quote to delete.
        try {
          await quotationsApi.markBooked(prefill.quotation.id, booking.id);
          window.dispatchEvent(new CustomEvent("quotation:created"));
        } catch {
          toast.error("Booking made, but the quote is still listed. Delete it from the Quotations panel.");
        }
      }
      bookingDraft.clear();
      setFormData(blankForm());
      toast.success(APP_MESSAGES.toastBookingCreatedSuccessfully);

      // ✅ AUTO-REFRESH: notify bookings list to refetch
      window.dispatchEvent(new CustomEvent("booking:created"));

      router.push("/dashboard/bookings");
    } catch (error: any) {
      if (!error.response?.data?.message) {
        toast.error(getApiErrorMessage(error, APP_MESSAGES.toastUnableToReachTheServerPleaseTryAgain));
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    clients: filteredClients,
    vehicles: filteredVehicles,
    drivers: filteredDrivers,
    allClients: clients,
    allVehicles: vehicles,
    allDrivers: drivers,
    services,
    servicesByCategory,
    formData,
    clientSearch,
    vehicleSearch,
    driverSearch,
    setClientSearch,
    setVehicleSearch,
    setDriverSearch,
    updateField,
    getSelectedClient,
    getSelectedVehicle,
    getSelectedDriver,
    handleSubmit,
    quote,
    quoteLoading,
    quoteError,
    draftReady: bookingDraft.ready,
    draftStorageAvailable: bookingDraft.storageAvailable,
    clearDraft,
  };
}
