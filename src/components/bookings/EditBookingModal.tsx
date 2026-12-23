"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FloppyDisk,
  CircleNotch as Loader2,
  CalendarDots as CalendarDays,
  Car,
  MapPin,
  UserCircle,
} from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import { bookingsApi } from "@/lib/api/bookings";
import { clientsApi } from "@/lib/api/clients";
import { driversApi } from "@/lib/api/drivers";
import { vehiclesApi } from "@/lib/api/vehicles";
import toast from "@/lib/notifications";
import type { Booking, BookingUpdate, Client, DriverListItem, Vehicle } from "@/lib/types";

interface EditBookingModalProps {
  booking: Booking;
  open: boolean;
  onClose: () => void;
  onSaved: (booking: Booking) => void;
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

export default function EditBookingModal({ booking, open, onClose, onSaved }: EditBookingModalProps) {
  const [vehicleId, setVehicleId] = useState(String(booking.vehicle_id));
  const [clientId, setClientId] = useState(String(booking.client_id));
  const [driverId, setDriverId] = useState(booking.driver_id ? String(booking.driver_id) : "");
  const [serviceType, setServiceType] = useState(booking.service_type || "selfdrive");
  const [pickupAt, setPickupAt] = useState(toLocalDateTime(booking.pickup_at || booking.start_date));
  const [returnAt, setReturnAt] = useState(toLocalDateTime(booking.scheduled_return_at || booking.end_date));
  const [pickupLocation, setPickupLocation] = useState(booking.pickup_location || "");
  const [returnLocation, setReturnLocation] = useState(booking.return_location || "");
  const [destination, setDestination] = useState(booking.destination || "");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [drivers, setDrivers] = useState<DriverListItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);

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
  }, [booking, open]);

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
      .filter(
        (vehicle) => vehicle.id === booking.vehicle_id || (!vehicle.is_archived && vehicle.status === "available")
      )
      .concat(current && !vehicles.some((vehicle) => vehicle.id === current.id) ? [current] : []);
  }, [booking.vehicle_id, vehicles]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!vehicleId || !pickupAt || !returnAt) {
      toast.error("Choose a vehicle, pickup time, and return time.");
      return;
    }
    if (new Date(returnAt) <= new Date(pickupAt)) {
      toast.error("The return time must be after the pickup time.");
      return;
    }

    const pickupIso = toIso(pickupAt);
    const returnIso = toIso(returnAt);
    if (!pickupIso || !returnIso) {
      toast.error("Please enter valid pickup and return times.");
      return;
    }

    const payload: BookingUpdate = {
      client_id: Number(clientId),
      vehicle_id: Number(vehicleId),
      service_type: serviceType as BookingUpdate["service_type"],
      // Keep the legacy calendar fields synchronized with the exact timestamps.
      start_date: pickupIso,
      end_date: returnIso,
      pickup_at: pickupIso,
      scheduled_return_at: returnIso,
      pickup_location: pickupLocation.trim() || null,
      return_location: returnLocation.trim() || null,
      destination: destination.trim() || null,
      driver_id: serviceType === "pro_driver" && driverId ? Number(driverId) : null,
    };

    setSaving(true);
    try {
      const updated = await bookingsApi.update(booking.id, payload);
      toast.success("Booking details updated.");
      onSaved(updated);
      onClose();
    } catch {
      // The shared API client already presents the server's useful error message.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit booking"
      subtitle="Change the vehicle, times, and trip locations."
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
            disabled={saving || loadingOptions}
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
          You can change the customer and trip details below. Important changes are saved in the booking history.
        </p>

        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
            <Car size={17} className="text-[var(--color-primary)]" aria-hidden="true" /> Customer, vehicle, and service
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
              disabled={loadingOptions}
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
          {serviceType === "pro_driver" && (
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Driver
              <select
                value={driverId}
                onChange={(event) => setDriverId(event.target.value)}
                className={`${inputClass} mt-1.5`}
              >
                <option value="">Choose a driver</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.full_name} · {driver.status === "available" ? "Available" : "On trip"}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>

        <section className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
            <CalendarDays size={17} className="text-[var(--color-success-text)]" aria-hidden="true" /> Pickup and return
            times
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Pickup date and time
              <input
                type="datetime-local"
                value={pickupAt}
                onChange={(event) => setPickupAt(event.target.value)}
                className={`${inputClass} mt-1.5`}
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

        <section className="space-y-4 border-t border-[var(--color-surface-border)] pt-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
            <MapPin size={17} className="text-purple-500" aria-hidden="true" /> Trip locations
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Pickup location
              <input
                value={pickupLocation}
                onChange={(event) => setPickupLocation(event.target.value)}
                placeholder="Where should the vehicle go?"
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
              Return location
              <input
                value={returnLocation}
                onChange={(event) => setReturnLocation(event.target.value)}
                placeholder="Where will the vehicle return?"
                className={`${inputClass} mt-1.5`}
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
            Destination <span className="font-normal">(optional)</span>
            <input
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="Where is the client going?"
              className={`${inputClass} mt-1.5`}
            />
          </label>
        </section>

        <p className="flex items-start gap-2 text-xs text-[var(--color-ink-muted)]">
          <UserCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> Changing the vehicle or times may
          update the booking price and is blocked if it would overlap another booking.
        </p>
      </form>
    </Modal>
  );
}
