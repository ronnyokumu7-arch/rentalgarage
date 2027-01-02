"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FloppyDisk,
  CircleNotch as Loader2,
  CalendarDots as CalendarDays,
  Car,
  MapPin,
  Money,
  NotePencil,
  Gauge,
} from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import EditBookingOutcome from "@/components/bookings/EditBookingOutcome";
import ChauffeurRateFields, { isWholeAmount } from "@/components/bookings/ChauffeurRateFields";
import { NO_REFUND_PICK, refundAmount, type RefundPick } from "@/components/booking-detail/RefundChoice";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/api-error";
import { bookingDetailApi, type EditQuote } from "@/lib/api/bookingDetail";
import { clientsApi } from "@/lib/api/clients";
import { driversApi } from "@/lib/api/drivers";
import { vehiclesApi } from "@/lib/api/vehicles";
import toast from "@/lib/notifications";
import type { Booking, BookingUpdate, Client, DriverListItem, Vehicle } from "@/lib/types";
import LocationInput from "@/components/ui/LocationInput";
import { canBeBooked } from "@/lib/bookings/onTime";
import type { EditFocus } from "@/hooks/booking-detail/useBookingActions";

interface EditBookingModalProps {
  booking: Booking;
  open: boolean;
  onClose: () => void;
  onSaved: (booking: Booking) => void;
  /** Open at these boxes (a card's own "Add" or "Fix" link). */
  focus?: EditFocus | null;
}

const inputClass =
  "w-full rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm text-[var(--color-ink)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20";

const toLocalDateTime = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const toIso = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

const whole = (value: unknown) => String(Math.round(Number(value || 0)));
/** A chauffeur booking's agreed rate, or "" (older bookings have none). */
const rateOf = (booking: Booking, key: "car_rate" | "driver_rate") => {
  const value = booking.service_details?.[key];
  return value === null || value === undefined || value === "" ? "" : whole(value);
};
/** A typed amount or reading: whole numbers only, empty = 0. */
const typed = (value: string) => (/^\d*$/.test(value.trim()) ? Number(value.trim() || 0) : NaN);

export default function EditBookingModal({ booking, open, onClose, onSaved, focus }: EditBookingModalProps) {
  const [vehicleId, setVehicleId] = useState(String(booking.vehicle_id));
  const [clientId, setClientId] = useState(String(booking.client_id));
  const [driverId, setDriverId] = useState(booking.driver_id ? String(booking.driver_id) : "");
  const [serviceType, setServiceType] = useState(booking.service_type || "selfdrive");
  const [pickupAt, setPickupAt] = useState(toLocalDateTime(booking.pickup_at || booking.start_date));
  const [returnAt, setReturnAt] = useState(toLocalDateTime(booking.scheduled_return_at || booking.end_date));
  const [pickupLocation, setPickupLocation] = useState(booking.pickup_location || "");
  const [returnLocation, setReturnLocation] = useState(booking.return_location || "");
  const [destination, setDestination] = useState(booking.destination || "");
  const [deliveryFee, setDeliveryFee] = useState(whole(booking.delivery_fee));
  const [tollFees, setTollFees] = useState(whole(booking.toll_fees));
  const [parkingFees, setParkingFees] = useState(whole(booking.parking_fees));
  const [notes, setNotes] = useState(booking.notes || "");
  const [carRate, setCarRate] = useState(rateOf(booking, "car_rate"));
  const [driverRate, setDriverRate] = useState(rateOf(booking, "driver_rate"));
  const [mileageOut, setMileageOut] = useState(booking.pickup_mileage != null ? String(booking.pickup_mileage) : "");
  const [mileageBack, setMileageBack] = useState(booking.return_mileage != null ? String(booking.return_mileage) : "");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [drivers, setDrivers] = useState<DriverListItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [useNewRate, setUseNewRate] = useState(false);
  const [pick, setPick] = useState<RefundPick>(NO_REFUND_PICK);
  const [quote, setQuote] = useState<EditQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ message: string; refund?: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setVehicleId(String(booking.vehicle_id));
    setClientId(String(booking.client_id));
    setDriverId(booking.driver_id ? String(booking.driver_id) : "");
    setServiceType(booking.service_type || "selfdrive");
    setPickupAt(toLocalDateTime(booking.pickup_at || booking.start_date));
    setReturnAt(toLocalDateTime(booking.scheduled_return_at || booking.end_date));
    setPickupLocation(booking.pickup_location || "");
    setReturnLocation(booking.return_location || "");
    setDestination(booking.destination || "");
    setDeliveryFee(whole(booking.delivery_fee));
    setTollFees(whole(booking.toll_fees));
    setParkingFees(whole(booking.parking_fees));
    setNotes(booking.notes || "");
    setCarRate(rateOf(booking, "car_rate"));
    setDriverRate(rateOf(booking, "driver_rate"));
    setMileageOut(booking.pickup_mileage != null ? String(booking.pickup_mileage) : "");
    setMileageBack(booking.return_mileage != null ? String(booking.return_mileage) : "");
  }, [booking, open]);

  // A card's "Add" or "Fix" link: straight to its boxes.
  useEffect(() => {
    if (!open || !focus) return;
    const timer = setTimeout(() => {
      const section = document.getElementById(`edit-booking-${focus}`);
      section?.scrollIntoView({ block: "center", behavior: "smooth" });
      section?.querySelector<HTMLElement>("input:not(:disabled), select:not(:disabled), textarea")?.focus();
    }, 150);
    return () => clearTimeout(timer);
  }, [open, focus]);

  useEffect(() => {
    if (!open) return;
    setLoadingOptions(true);
    Promise.all([
      Promise.all([vehiclesApi.list({ page_size: 200, include_archived: true }), clientsApi.list()]),
      driversApi.list({ page_size: 200, include_archived: false }),
    ])
      .then(([[vehicleItems, clientItems], driverItems]) => {
        setVehicles(vehicleItems);
        setClients(clientItems);
        setDrivers(driverItems);
      })
      .catch(() => toast.error("Could not load vehicles and drivers. Please try again."))
      .finally(() => setLoadingOptions(false));
  }, [open]);

  const selectableVehicles = useMemo(() => {
    const current = vehicles.find((vehicle) => vehicle.id === booking.vehicle_id);
    return vehicles
      .filter((vehicle) => vehicle.id === booking.vehicle_id || canBeBooked(vehicle))
      .concat(current && !vehicles.some((vehicle) => vehicle.id === current.id) ? [current] : []);
  }, [booking.vehicle_id, vehicles]);

  const started = booking.status === "active";
  // Once the trip is over only the places, notes and mileage change (the server says the same).
  const finished = booking.status === "completed";
  const oldService = booking.service_type || "selfdrive";
  // Tolls and parking on the way (expressway, JKIA parking): self-drive and airport keep them here.
  const tollsHere = serviceType === "airport_transfer" || serviceType === "selfdrive";
  const hasMileageOut = typeof booking.pickup_mileage === "number" && (started || finished);
  const hasMileageBack = typeof booking.return_mileage === "number";

  // Only what really changed is sent, so nothing else on the booking moves.
  const terms: BookingUpdate = {};
  if (clientId && Number(clientId) !== booking.client_id) terms.client_id = Number(clientId);
  if (vehicleId && Number(vehicleId) !== booking.vehicle_id) terms.vehicle_id = Number(vehicleId);
  if (serviceType !== oldService) terms.service_type = serviceType as BookingUpdate["service_type"];
  if (pickupAt && pickupAt !== toLocalDateTime(booking.pickup_at || booking.start_date))
    terms.pickup_at = toIso(pickupAt);
  if (returnAt && returnAt !== toLocalDateTime(booking.scheduled_return_at || booking.end_date))
    terms.scheduled_return_at = toIso(returnAt);
  if (serviceType !== "selfdrive") {
    const want = driverId ? Number(driverId) : null;
    if (want !== (booking.driver_id ?? null)) terms.driver_id = want;
  } else if (oldService === "pro_driver" && booking.driver_id) {
    terms.driver_id = null;
  }
  // Chauffeur: the car rate and the driver fee per day (services/chauffeur.py on the server).
  const chauffeur = serviceType === "pro_driver";
  const pickedVehicle = vehicles.find((vehicle) => String(vehicle.id) === vehicleId);
  const pickedDriver = drivers.find((driver) => String(driver.id) === driverId);
  const carFile = pickedVehicle?.daily_rate != null ? Number(pickedVehicle.daily_rate) : null;
  const driverFile = pickedDriver ? Number(pickedDriver.daily_fee || 0) : null;
  const ownDriver = pickedDriver?.employment_type === "client";
  const ratesOk = !chauffeur || (isWholeAmount(carRate) && (ownDriver || isWholeAmount(driverRate)));
  if (chauffeur && !finished && ratesOk) {
    const sent: Record<string, number> = {};
    if (carRate.trim() && carRate !== rateOf(booking, "car_rate")) sent.car_rate = Number(carRate);
    if (!ownDriver && driverRate.trim() && driverRate !== rateOf(booking, "driver_rate"))
      sent.driver_rate = Number(driverRate);
    if (Object.keys(sent).length) terms.service_details = { ...(booking.service_details || {}), ...sent };
  }
  const delivery = typed(deliveryFee);
  const tolls = typed(tollFees);
  const parking = typed(parkingFees);
  if (!finished) {
    if (delivery !== Number(booking.delivery_fee || 0)) terms.delivery_fee = delivery;
    if (tollsHere && tolls !== Number(booking.toll_fees || 0)) terms.toll_fees = tolls;
    if (tollsHere && parking !== Number(booking.parking_fees || 0)) terms.parking_fees = parking;
  }

  // Places, notes and mileage never touch the price.
  const places: BookingUpdate = {};
  if (pickupLocation.trim() !== (booking.pickup_location || "").trim())
    places.pickup_location = pickupLocation.trim() || null;
  if (returnLocation.trim() !== (booking.return_location || "").trim())
    places.return_location = returnLocation.trim() || null;
  if (destination.trim() !== (booking.destination || "").trim()) places.destination = destination.trim() || null;
  if (notes.trim() !== (booking.notes || "").trim()) places.notes = notes.trim() || null;
  const out = hasMileageOut ? typed(mileageOut) : NaN;
  const back = hasMileageBack ? typed(mileageBack) : NaN;
  if (hasMileageOut && mileageOut.trim() && out !== booking.pickup_mileage) places.pickup_mileage = out;
  if (hasMileageBack && mileageBack.trim() && back !== booking.return_mileage) places.return_mileage = back;

  // Only the terms are worked out by the server.
  const termsKey = Object.keys(terms).length ? JSON.stringify(terms) : "";
  const placesChanged = Object.keys(places).length > 0;
  const missing =
    !pickupAt || !returnAt
      ? "Choose a pickup time and a return time."
      : new Date(returnAt) <= new Date(pickupAt)
        ? "The return time must be after the pickup time."
        : !finished && serviceType === "pro_driver" && !driverId
          ? "Choose a driver."
          : !ratesOk || [delivery, tollsHere ? tolls : 0, tollsHere ? parking : 0].some(Number.isNaN)
            ? "Type fees in whole shillings, with no commas or cents."
            : (hasMileageOut && (!mileageOut.trim() || Number.isNaN(out))) ||
                (hasMileageBack && (!mileageBack.trim() || Number.isNaN(back)))
              ? "Type the mileage as a whole number of km, with no commas."
              : hasMileageOut && hasMileageBack && back < out
                ? `The car went out at ${out} km, so it can't come back with less.`
                : null;
  const askKey = open && !missing && termsKey ? `${termsKey}|${useNewRate}` : "";

  // Another car or driver: back to the agreed price until the agency picks.
  useEffect(() => setUseNewRate(false), [vehicleId, driverId, serviceType, open]);
  // Another driver: their own fee, until one is typed (the car keeps the agreed rate).
  useEffect(() => {
    if (!open || !driverId || driverId === String(booking.driver_id ?? "")) return;
    const picked = drivers.find((driver) => String(driver.id) === driverId);
    if (picked) setDriverRate(picked.employment_type === "client" ? "0" : whole(picked.daily_fee));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverId, open]);
  // New amounts: the refund is chosen again.
  useEffect(() => {
    setPick(NO_REFUND_PICK);
    setFailure(null);
  }, [askKey, open]);

  useEffect(() => {
    setProblem(null);
    if (!askKey) {
      setQuote(null);
      setQuoting(false);
      return;
    }
    let live = true;
    setQuoting(true);
    const timer = setTimeout(async () => {
      try {
        const q = await bookingDetailApi.quoteEdit(booking.id, { ...terms, use_new_rate: useNewRate });
        if (live) setQuote(q);
      } catch (error) {
        if (live) {
          setQuote(null);
          setProblem(getApiErrorMessage(error, "This change can't be made."));
        }
      } finally {
        if (live) setQuoting(false);
      }
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // `askKey` stands for `terms` and `useNewRate`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askKey, booking.id]);

  const overpaid = quote?.money.overpaid ?? 0;
  const refund = overpaid > 0 ? refundAmount(pick, overpaid) : null;
  const ready =
    !missing && (termsKey ? Boolean(quote) && !quoting && !(overpaid > 0 && refund === null) : placesChanged);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setFailure(null);
    try {
      const updated = await bookingDetailApi.applyEdit(booking.id, {
        ...terms,
        ...places,
        ...(termsKey ? { use_new_rate: useNewRate } : {}),
        ...(refund !== null ? { refund } : {}),
      });
      toast.success("Booking details updated.");
      onSaved(updated);
      onClose();
    } catch (error) {
      setFailure({
        message: getApiErrorMessage(error, "We couldn't save these changes."),
        refund: getApiFieldErrors(error)?.refund,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit booking"
      subtitle={
        finished ? "Change the places, notes, and mileage." : "Change the vehicle, times, fees, places, and notes."
      }
      size="lg"
      closeDisabled={saving}
      footer={
        <div className="flex items-center justify-end gap-3 bg-[var(--color-bg)]/50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-ui border border-[var(--color-surface-border)] px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-booking-form"
            disabled={saving || loadingOptions || !ready}
            className="inline-flex items-center gap-2 rounded-ui bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <FloppyDisk size={16} aria-hidden="true" />
            )}
            Save changes
          </button>
        </div>
      }
    >
      <form id="edit-booking-form" onSubmit={handleSubmit} className="space-y-5">
        <p className="rounded-ui bg-[var(--color-surface-hover)] px-3.5 py-3 text-xs text-[var(--color-ink-muted)]">
          {finished
            ? "This trip is over, so only its places, notes, and mileage can change. To change what the client pays, change the invoice."
            : "You can change the customer and trip details below. Important changes are saved in the booking history."}
        </p>

        {!finished && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <Car size={17} className="text-[var(--color-primary)]" aria-hidden="true" /> Customer, vehicle, and
              service
            </div>
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Customer
              <select
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                className={`${inputClass} mt-1.5`}
                disabled={loadingOptions}
              >
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.full_name} · {client.phone}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Vehicle
              <select
                value={vehicleId}
                onChange={(event) => setVehicleId(event.target.value)}
                className={`${inputClass} mt-1.5`}
                disabled={loadingOptions || started}
              >
                {selectableVehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.make} {vehicle.model} · {vehicle.plate_number}{" "}
                    {vehicle.id === booking.vehicle_id ? "(current)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Booking type
              <select
                value={serviceType}
                onChange={(event) => setServiceType(event.target.value as typeof serviceType)}
                className={`${inputClass} mt-1.5`}
              >
                <option value="selfdrive">Self-drive</option>
                <option value="pro_driver">With a driver</option>
                <option value="airport_transfer">Airport transfer</option>
                <option value="wedding">Wedding service</option>
              </select>
            </label>
            {serviceType !== "selfdrive" && (
              <label id="edit-booking-driver" className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                Driver {serviceType !== "pro_driver" && <span className="font-normal">(optional)</span>}
                <select
                  value={driverId}
                  onChange={(event) => setDriverId(event.target.value)}
                  className={`${inputClass} mt-1.5`}
                >
                  <option value="">{serviceType === "pro_driver" ? "Choose a driver" : "No driver yet"}</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.full_name} · {driver.status === "available" ? "Available" : "On trip"}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>
        )}

        {!finished && (
          <section className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <CalendarDays size={17} className="text-[var(--color-success-text)]" aria-hidden="true" /> Pickup and
              return times
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                Pickup date and time
                <input
                  type="datetime-local"
                  value={pickupAt}
                  onChange={(event) => setPickupAt(event.target.value)}
                  className={`${inputClass} mt-1.5`}
                  disabled={started}
                  required
                />
              </label>
              <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                Return date and time
                <input
                  type="datetime-local"
                  value={returnAt}
                  onChange={(event) => setReturnAt(event.target.value)}
                  className={`${inputClass} mt-1.5`}
                  required
                />
              </label>
            </div>
          </section>
        )}

        {!finished && chauffeur && (
          <section id="edit-booking-rates" className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <Money size={17} className="text-[var(--color-warning-text)]" aria-hidden="true" /> Price per day
            </div>
            <ChauffeurRateFields
              carRate={carRate}
              driverRate={driverRate}
              carFile={carFile}
              driverFile={driverFile}
              ownDriver={ownDriver}
              onCarRate={setCarRate}
              onDriverRate={setDriverRate}
              currency={booking.currency_code || "KES"}
              inputClass={inputClass}
            />
          </section>
        )}

        {!finished && (
          <section id="edit-booking-fees" className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <Money size={17} className="text-[var(--color-warning-text)]" aria-hidden="true" /> Fees in the price
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                Delivery fee ({booking.currency_code || "KES"})
                <input
                  inputMode="numeric"
                  value={deliveryFee}
                  onChange={(event) => setDeliveryFee(event.target.value)}
                  className={`${inputClass} mt-1.5`}
                />
              </label>
              {tollsHere && (
                <>
                  <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                    Tolls ({booking.currency_code || "KES"})
                    <input
                      inputMode="numeric"
                      value={tollFees}
                      onChange={(event) => setTollFees(event.target.value)}
                      className={`${inputClass} mt-1.5`}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                    Parking ({booking.currency_code || "KES"})
                    <input
                      inputMode="numeric"
                      value={parkingFees}
                      onChange={(event) => setParkingFees(event.target.value)}
                      className={`${inputClass} mt-1.5`}
                    />
                  </label>
                </>
              )}
            </div>
          </section>
        )}

        <section id="edit-booking-places" className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
            <MapPin size={17} className="text-primary-text" aria-hidden="true" /> Trip locations
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Pickup location
              <LocationInput
                value={pickupLocation}
                onChange={setPickupLocation}
                placeholder="Where should the vehicle go?"
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Return location
              <LocationInput
                value={returnLocation}
                onChange={setReturnLocation}
                placeholder="Where will the vehicle return?"
                className={`${inputClass} mt-1.5`}
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
            Destination <span className="font-normal">(optional)</span>
            <LocationInput
              value={destination}
              onChange={setDestination}
              placeholder="Where is the client going?"
              className={`${inputClass} mt-1.5`}
            />
          </label>
        </section>

        <section id="edit-booking-notes" className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
            <NotePencil size={17} className="text-primary-text" aria-hidden="true" /> Notes
          </div>
          <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
            For your team only. The client never sees them.
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="For example: the client calls on landing, needs a child seat."
              className={`${inputClass} mt-1.5 resize-y`}
            />
          </label>
        </section>

        {(hasMileageOut || hasMileageBack) && (
          <section id="edit-booking-mileage" className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
              <Gauge size={17} className="text-primary-text" aria-hidden="true" /> Mileage
            </div>
            <p className="text-xs text-[var(--color-ink-muted)]">Fix a reading that was typed wrong.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {hasMileageOut && (
                <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                  Mileage out (km)
                  <input
                    inputMode="numeric"
                    value={mileageOut}
                    onChange={(event) => setMileageOut(event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  />
                </label>
              )}
              {hasMileageBack && (
                <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
                  Mileage back (km)
                  <input
                    inputMode="numeric"
                    value={mileageBack}
                    onChange={(event) => setMileageBack(event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  />
                </label>
              )}
            </div>
          </section>
        )}

        {started && (
          <p className="text-sm text-ink-muted">The trip has started, so its car and pickup time can&apos;t change.</p>
        )}

        <div aria-live="polite">
          {missing || problem ? (
            <p
              className="rounded-ui border border-danger-border bg-danger-bg p-3 text-sm text-danger-text"
              role="alert"
            >
              {missing || problem}
            </p>
          ) : quote ? (
            <EditBookingOutcome
              quote={quote}
              rateOf={terms.vehicle_id ? "this car" : "this driver"}
              useNewRate={useNewRate}
              onUseNewRate={setUseNewRate}
              pick={pick}
              onPick={setPick}
              refund={refund}
              refundError={failure?.refund}
            />
          ) : quoting ? (
            <div className="flex justify-center py-4">
              <Spinner size="md" label="Working out the new price" />
            </div>
          ) : (
            placesChanged && <p className="text-sm text-ink-muted">The price and the invoice stay the same.</p>
          )}
        </div>
        {failure && !failure.refund && (
          <p className="rounded-ui border border-danger-border bg-danger-bg p-3 text-sm text-danger-text" role="alert">
            {failure.message}
          </p>
        )}
      </form>
    </Modal>
  );
}
