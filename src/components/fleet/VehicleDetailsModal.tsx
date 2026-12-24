"use client";

import CarInsuranceFields from "@/components/fleet/CarInsuranceFields";
import {
  EMPTY_INSURANCE,
  type InsuranceDraft,
  insuranceDraftFrom,
  insurancePayload,
  insuranceProblems,
} from "@/lib/fleet/insurance";
import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import toast from "@/lib/notifications";
import { X, CircleNotch as Loader2, Wrench, Shield } from "@phosphor-icons/react/ssr";
import { vehiclesApi } from "@/lib/api/vehicles";
import type { Vehicle } from "@/lib/types";
import OverlayPortal from "@/components/ui/OverlayPortal";
import CarBodySeatsFields from "@/components/forms/CarBodySeatsFields";
import CarMakeModelFields from "@/components/forms/CarMakeModelFields";
import { parseSeats } from "@/lib/fleet/body-types";

interface VehicleDetailsModalProps {
  vehicle: Vehicle | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormState {
  make: string;
  model: string;
  year: number;
  plate_number: string;
  vin: string;
  body_type: string;
  seats: string;
  daily_rate: string;
  deposit_amount: string;
  current_mileage: string;
  next_service_km: string;
  notes: string;
  supports_airport_transfer: boolean;
  airport_transfer_base_rate: string;
  supports_wedding_service: boolean;
  wedding_base_rate: string;
  features: string;
  // ✅ NEW: Insurance fields
  insurance_number: string;
  insurance_expiry: string;
}

const EMPTY_FORM: FormState = {
  make: "",
  model: "",
  year: new Date().getFullYear(),
  plate_number: "",
  vin: "",
  body_type: "",
  seats: "",
  daily_rate: "",
  deposit_amount: "",
  current_mileage: "",
  next_service_km: "",
  notes: "",
  supports_airport_transfer: false,
  airport_transfer_base_rate: "",
  supports_wedding_service: false,
  wedding_base_rate: "",
  features: "",
  // ✅ NEW: Insurance fields initialized
  insurance_number: "",
  insurance_expiry: "",
};

export default function VehicleDetailsModal({ vehicle, isOpen, onClose, onSuccess }: VehicleDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [insurance, setInsurance] = useState<InsuranceDraft>(EMPTY_INSURANCE);
  const [triedSave, setTriedSave] = useState(false);

  useEffect(() => {
    if (!vehicle || !isOpen) return;
    setForm({
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      plate_number: vehicle.plate_number,
      vin: vehicle.vin ?? "",
      body_type: vehicle.body_type ?? "",
      seats: vehicle.seats ? String(vehicle.seats) : "",
      daily_rate: String(Number(vehicle.daily_rate)),
      deposit_amount: String(Number(vehicle.deposit_amount ?? 0)),
      current_mileage: String(vehicle.current_mileage),
      next_service_km:
        vehicle.next_service_km !== null && vehicle.next_service_km !== undefined
          ? String(vehicle.next_service_km)
          : "",
      notes: vehicle.notes ?? "",
      supports_airport_transfer: !!vehicle.supports_airport_transfer,
      airport_transfer_base_rate:
        vehicle.airport_transfer_base_rate !== null && vehicle.airport_transfer_base_rate !== undefined
          ? String(Number(vehicle.airport_transfer_base_rate))
          : "",
      supports_wedding_service: !!vehicle.supports_wedding_service,
      wedding_base_rate:
        vehicle.wedding_base_rate !== null && vehicle.wedding_base_rate !== undefined
          ? String(Number(vehicle.wedding_base_rate))
          : "",
      features: vehicle.features ? vehicle.features.join(", ") : "",
      // ✅ NEW: Load insurance fields from vehicle data
      insurance_number: vehicle.insurance_number ?? "",
      insurance_expiry: vehicle.insurance_expiry ?? "",
    });
    setInsurance(insuranceDraftFrom(vehicle));
    setTriedSave(false);
  }, [vehicle, isOpen]);

  if (!isOpen || !vehicle) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicle) return;
    // Body type and seats: optional here so older cars can still be edited, but never cleared.
    const seats = parseSeats(form.seats);
    if (form.seats.trim() && seats === null) {
      toast.error("Seats must be a whole number from 1 to 60.");
      return;
    }
    if (Object.keys(insuranceProblems(insurance)).length > 0) {
      setTriedSave(true);
      toast.error("Check the insurance excess.");
      return;
    }
    setLoading(true);

    try {
      const featuresList = form.features.trim()
        ? form.features
            .split(",")
            .map((f) => f.trim())
            .filter(Boolean)
        : null;

      const common = {
        daily_rate: Number(form.daily_rate) || 0,
        deposit_amount: Number(form.deposit_amount) || 0,
        current_mileage: Number(form.current_mileage) || 0,
        next_service_km: form.next_service_km.trim() === "" ? null : Number(form.next_service_km),
        notes: form.notes.trim() === "" ? null : form.notes.trim(),
        supports_airport_transfer: form.supports_airport_transfer,
        airport_transfer_base_rate:
          form.supports_airport_transfer && form.airport_transfer_base_rate.trim() !== ""
            ? Number(form.airport_transfer_base_rate)
            : null,
        supports_wedding_service: form.supports_wedding_service,
        wedding_base_rate:
          form.supports_wedding_service && form.wedding_base_rate.trim() !== "" ? Number(form.wedding_base_rate) : null,
        features: featuresList,
        // ✅ NEW: Include insurance fields in the update payload
        insurance_number: form.insurance_number.trim() === "" ? null : form.insurance_number.trim(),
        insurance_expiry: form.insurance_expiry.trim() === "" ? null : form.insurance_expiry.trim(),
        ...insurancePayload(insurance),
      };

      await vehiclesApi.update(vehicle.id, {
        ...common,
        make: form.make.trim(),
        model: form.model.trim(),
        year: Number(form.year),
        plate_number: form.plate_number.trim().toUpperCase(),
        vin: form.vin.trim() === "" ? null : form.vin.trim().toUpperCase(),
        ...(form.body_type ? { body_type: form.body_type } : {}),
        ...(seats !== null ? { seats } : {}),
      });

      toast.success(APP_MESSAGES.toastVehicleDetailsUpdated);
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string; message?: string } } };
      toast.error(err.response?.data?.message || err.response?.data?.detail || APP_MESSAGES.toastFailedToUpdateVehicle);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all";

  const labelClass = "block text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5";

  const toggleClass = (on: boolean) =>
    `relative w-9 h-5 rounded-full transition-colors ${on ? "bg-[var(--color-primary)]" : "bg-[var(--color-surface-border)]"}`;

  return (
    <OverlayPortal onClose={onClose}>
      <div
        className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 animate-in fade-in animate-duration-200"
        onClick={onClose}
      >
        <div
          className="w-full sm:max-w-lg bg-[var(--color-surface)] rounded-t-ui sm:rounded-ui border-t sm:border border-[var(--color-surface-border)] shadow-2xl sm:shadow-[var(--shadow-dropdown)] animate-in slide-in-from-bottom sm:zoom-in-95 sm:slide-in-from-bottom-0 animate-duration-200 max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--color-surface-border)] flex-shrink-0">
            <div>
              <h2 className="text-base font-bold text-[var(--color-ink)]">Edit Vehicle Details</h2>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                {vehicle.make} {vehicle.model} · {vehicle.plate_number}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[var(--color-surface-hover)] transition-colors"
              aria-label="Close"
            >
              <X size={18} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Identity */}
            {
              <>
                <div className="grid grid-cols-2 gap-3">
                  <CarMakeModelFields
                    make={form.make}
                    model={form.model}
                    onMakeChange={(make) => setForm({ ...form, make, model: "" })}
                    onModelChange={(model) => setForm({ ...form, model })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Year</label>
                    <input
                      required
                      type="number"
                      min={1900}
                      max={new Date().getFullYear() + 1}
                      value={form.year}
                      onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Plate</label>
                    <input
                      required
                      type="text"
                      value={form.plate_number}
                      onChange={(e) => setForm({ ...form, plate_number: e.target.value.toUpperCase() })}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <CarBodySeatsFields
                    bodyType={form.body_type}
                    seats={form.seats}
                    onBodyTypeChange={(body_type) => setForm((f) => ({ ...f, body_type }))}
                    onSeatsChange={(seats) => setForm((f) => ({ ...f, seats }))}
                    required={!!vehicle.body_type}
                  />
                </div>
                <div>
                  <label className={labelClass}>VIN</label>
                  <input
                    type="text"
                    value={form.vin}
                    onChange={(e) => setForm({ ...form, vin: e.target.value.toUpperCase() })}
                    className={`${inputClass} font-mono`}
                    placeholder="Optional"
                  />
                </div>
              </>
            }

            {/* Pricing + Mileage */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Daily Rate (KES)</label>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.daily_rate}
                  onChange={(e) => setForm({ ...form, daily_rate: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Deposit (KES)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.deposit_amount}
                  onChange={(e) => setForm({ ...form, deposit_amount: e.target.value })}
                  placeholder="0 = no deposit"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Current Mileage (km)</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={form.current_mileage}
                  onChange={(e) => setForm({ ...form, current_mileage: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Next Service (km)</label>
              <input
                type="number"
                min={0}
                value={form.next_service_km}
                onChange={(e) => setForm({ ...form, next_service_km: e.target.value })}
                className={inputClass}
                placeholder="Optional"
              />
            </div>

            {/* ✅ NEW: Compliance & Insurance */}
            <div className="rounded-ui border border-[var(--color-surface-border)] p-3 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <Shield size={14} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                <p className="text-xs font-semibold text-[var(--color-ink)]">Compliance & Insurance</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Insurance Policy Number</label>
                  <input
                    type="text"
                    value={form.insurance_number}
                    onChange={(e) => setForm({ ...form, insurance_number: e.target.value })}
                    className={inputClass}
                    placeholder="e.g. POL-12345678"
                  />
                </div>
                <div>
                  <label className={labelClass}>Insurance Expiry Date</label>
                  <input
                    type="date"
                    value={form.insurance_expiry}
                    onChange={(e) => setForm({ ...form, insurance_expiry: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <CarInsuranceFields value={insurance} onChange={setInsurance} showErrors={triedSave} />
            </div>

            {/* Service toggles */}
            <div className="rounded-ui border border-[var(--color-surface-border)] p-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--color-ink)]">Airport Transfer</p>
                  <p className="text-2xs text-[var(--color-ink-muted)]">Offer this vehicle for airport runs</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, supports_airport_transfer: !form.supports_airport_transfer })}
                  className={toggleClass(form.supports_airport_transfer)}
                  aria-pressed={form.supports_airport_transfer}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${form.supports_airport_transfer ? "translate-x-4" : ""}`}
                  />
                </button>
              </div>
              {form.supports_airport_transfer && (
                <div>
                  <label className={labelClass}>Airport Base Rate (KES)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.airport_transfer_base_rate}
                    onChange={(e) => setForm({ ...form, airport_transfer_base_rate: e.target.value })}
                    className={inputClass}
                  />
                </div>
              )}
            </div>

            <div className="rounded-ui border border-[var(--color-surface-border)] p-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--color-ink)]">Wedding Service</p>
                  <p className="text-2xs text-[var(--color-ink-muted)]">Offer this vehicle for wedding events</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, supports_wedding_service: !form.supports_wedding_service })}
                  className={toggleClass(form.supports_wedding_service)}
                  aria-pressed={form.supports_wedding_service}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${form.supports_wedding_service ? "translate-x-4" : ""}`}
                  />
                </button>
              </div>
              {form.supports_wedding_service && (
                <div>
                  <label className={labelClass}>Wedding Base Rate (KES)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.wedding_base_rate}
                    onChange={(e) => setForm({ ...form, wedding_base_rate: e.target.value })}
                    className={inputClass}
                  />
                </div>
              )}
            </div>

            {/* Features & Equipment */}
            <div className="rounded-ui border border-cyan-500/20 bg-cyan-500/5 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Wrench size={14} className="text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <p className="text-xs font-semibold text-[var(--color-ink)]">Features & Equipment</p>
              </div>
              <textarea
                rows={3}
                value={form.features}
                onChange={(e) => setForm({ ...form, features: e.target.value })}
                className={`${inputClass} h-auto py-2 resize-none`}
                placeholder="Spare Wheel, Car Jack, First Aid Kit, Radio, Reflective Vest"
              />
              <p className="text-2xs text-[var(--color-ink-muted)] leading-relaxed">
                Separate items with commas. These appear on the client&apos;s handover checklist at signing.
              </p>
            </div>

            {/* Notes */}
            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className={`${inputClass} h-auto py-2 resize-none`}
                placeholder="Optional notes about this vehicle"
              />
            </div>
          </form>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-[var(--color-surface-border)] flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 h-10 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-xs font-bold text-[var(--color-ink)] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 h-10 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Saving…
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}
