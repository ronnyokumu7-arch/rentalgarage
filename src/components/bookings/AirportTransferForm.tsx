"use client";

import { useEffect } from "react";
import { MapPin, User, Airplane as Plane, CircleNotch as Loader2, CheckCircle } from "@phosphor-icons/react/ssr";
import { useNewBooking, type NewBookingPrefill } from "@/hooks/bookings/useNewBooking";
import ClientSearch from "./ClientSearch";
import VehicleSearch from "./VehicleSearch";
import DriverSearch from "./DriverSearch";
import BookingSummary from "./BookingSummary";
import AddressAutocomplete from "@/components/ui/AddressAutocomplete";
import PremiumDateAndTimePicker from "./booking_form/PremiumDateAndTimePicker";

// ✅ Sections use the same container pattern as BookingForm / NewClientForm
const sectionClass = "bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] p-4 sm:p-5";

interface AirportTransferFormProps {
  formId?: string;
  onClose?: () => void;
  prefill?: NewBookingPrefill;
}

export default function AirportTransferForm({ formId, onClose, prefill }: AirportTransferFormProps) {
  const {
    loading,
    clients,
    vehicles,
    drivers,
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
    allClients,
    allVehicles,
    allDrivers, // ✅ full lists for display resolution
  } = useNewBooking(prefill);

  const selectedClient = getSelectedClient();
  const selectedVehicle = getSelectedVehicle();
  const selectedDriver = getSelectedDriver();

  // ✅ Set service_type to airport_transfer on mount
  useEffect(() => {
    if (formData.service_type !== "airport_transfer") {
      updateField("service_type", "airport_transfer");
    }
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSubmit(e);
    if (!loading && onClose) onClose();
  };

  return (
    <form id={formId} onSubmit={onSubmit} className="w-full space-y-6">
      {/* ── Section 1: Client & Vehicle ──────────────────────────── */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-ui bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center">
            <User size={16} aria-hidden="true" />
          </div>
          <h3 className="text-sm font-bold text-[var(--color-ink)]">Client & Vehicle</h3>
        </div>

        <div className="space-y-3">
          <ClientSearch
            selectedClientId={formData.client_id}
            clients={clients}
            allClients={allClients}
            searchQuery={clientSearch}
            onSearchChange={setClientSearch}
            onSelect={(client) => {
              updateField("client_id", client?.id ? client.id.toString() : "");
              setClientSearch("");
            }}
          />

          <VehicleSearch
            selectedVehicleId={formData.vehicle_id}
            vehicles={vehicles}
            allVehicles={allVehicles}
            searchQuery={vehicleSearch}
            onSearchChange={setVehicleSearch}
            onSelect={(vehicle) => {
              updateField("vehicle_id", vehicle?.id ? vehicle.id.toString() : "");
              setVehicleSearch("");
            }}
          />

          <DriverSearch
            selectedDriverId={formData.driver_id}
            drivers={drivers}
            allDrivers={allDrivers}
            searchQuery={driverSearch}
            onSearchChange={setDriverSearch}
            onSelect={(driver) => {
              updateField("driver_id", driver?.id ? driver.id.toString() : "");
              setDriverSearch("");
            }}
          />
        </div>
      </section>

      {/* ── Section 2: Pickup & Drop-off Schedule ────────────────── */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-ui bg-sky-500/10 text-sky-500 flex items-center justify-center">
            <Plane size={16} aria-hidden="true" />
          </div>
          <h3 className="text-sm font-bold text-[var(--color-ink)]">Pickup & Drop-off Schedule</h3>
        </div>

        <input type="hidden" name="service_type" value="airport_transfer" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <PremiumDateAndTimePicker
            label="Pickup Date & Time"
            value={formData.pickup_at}
            onChange={(datetime) => {
              updateField("pickup_at", datetime);
              // ✅ Prefill return = pickup + 24h (only when pickup is chosen)
              if (!formData.scheduled_return_at || new Date(formData.scheduled_return_at) <= new Date(datetime)) {
                const d = new Date(datetime);
                d.setDate(d.getDate() + 1);
                const pad = (n: number) => String(n).padStart(2, "0");
                updateField(
                  "scheduled_return_at",
                  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
                );
              }
            }}
            required
          />
          <PremiumDateAndTimePicker
            label="Return/Drop-off Time"
            value={formData.scheduled_return_at}
            onChange={(datetime) => updateField("scheduled_return_at", datetime)}
            floor={formData.pickup_at ? new Date(formData.pickup_at).toISOString() : undefined}
            exclusiveFloor
            required
          />
        </div>
      </section>

      {/* ── Section 3: Locations ──────────────────────────────────── */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-ui bg-primary-muted text-primary-text flex items-center justify-center">
            <MapPin size={16} aria-hidden="true" />
          </div>
          <h3 className="text-sm font-bold text-[var(--color-ink)]">Locations</h3>
        </div>

        <div className="space-y-3">
          <AddressAutocomplete
            value={formData.pickup_location}
            onChange={(value) => updateField("pickup_location", value)}
            label="Pickup Location"
            placeholder="Enter the pickup address..."
          />

          <AddressAutocomplete
            value={formData.return_location}
            onChange={(value) => updateField("return_location", value)}
            label="Return Location"
            placeholder="Enter the return address..."
          />

          <AddressAutocomplete
            value={formData.destination}
            onChange={(value) => updateField("destination", value)}
            label="Destination (optional)"
            placeholder="Enter the destination address..."
          />
        </div>
      </section>

      {/* ── Right Sidebar: Summary & Submit ────────────────────── */}
      <div className="lg:sticky lg:top-4 space-y-3">
        <BookingSummary
          client={selectedClient}
          vehicle={selectedVehicle}
          driver={selectedDriver}
          startDate={formData.pickup_at}
          endDate={formData.scheduled_return_at}
          totalAmount={quote?.total ? parseFloat(quote.total.toString()) : 0}
          serviceType="airport_transfer"
          quote={quote}
          quoteLoading={quoteLoading}
        />

        {!formId && (
          <button
            type="submit"
            disabled={loading || quoteLoading}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] shadow-lg shadow-[var(--color-primary)]/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading || quoteLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Creating booking...
              </>
            ) : (
              <>
                <CheckCircle size={16} aria-hidden="true" /> Create Booking
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
