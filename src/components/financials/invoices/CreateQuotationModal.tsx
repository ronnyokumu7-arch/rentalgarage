"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CircleNotch as Loader2, FileText } from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import Modal from "@/components/ui/Modal";
import { vehiclesApi } from "@/lib/api/vehicles";
import { quotationsApi } from "@/lib/api/invoices";
import type { Vehicle } from "@/lib/types";
import { useAuth } from "@/context/auth-context";
import { useSessionDraft } from "@/hooks/useSessionDraft";
import { copyText } from "@/lib/utils/clipboard";

interface CreateQuotationModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}

const inputClass =
  "w-full px-3.5 py-3 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none text-sm";
const labelClass = "block text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5";

export default function CreateQuotationModal({ open, onClose, onCreated }: CreateQuotationModalProps) {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [pickupAt, setPickupAt] = useState("");
  const [returnAt, setReturnAt] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [returnLocation, setReturnLocation] = useState("");
  const [notes, setNotes] = useState("");

  const quotationDraftKey = user?.id && user.tenant_id ? `rg:draft:quotation:${user.tenant_id}:${user.id}` : null;
  const quotationDraft = useSessionDraft(
    quotationDraftKey,
    {
      clientName,
      clientEmail,
      clientPhone,
      vehicleId,
      pickupAt,
      returnAt,
      pickupLocation,
      returnLocation,
      notes,
    },
    (saved) => {
      setClientName(saved.clientName);
      setClientEmail(saved.clientEmail);
      setClientPhone(saved.clientPhone);
      setVehicleId(saved.vehicleId);
      setPickupAt(saved.pickupAt);
      setReturnAt(saved.returnAt);
      setPickupLocation(saved.pickupLocation);
      setReturnLocation(saved.returnLocation);
      setNotes(saved.notes);
    }
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingVehicles(true);
    vehiclesApi
      .list({ status: "available", page_size: 200 })
      .then((items) => {
        if (!cancelled) setVehicles(items);
      })
      .catch(() => {
        if (!cancelled) toast.error(APP_MESSAGES.toastCouldNotLoadAvailableVehicles);
      })
      .finally(() => {
        if (!cancelled) setLoadingVehicles(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const selectedVehicle = useMemo(() => vehicles.find((v) => String(v.id) === vehicleId), [vehicles, vehicleId]);

  const reset = () => {
    setClientName("");
    setClientEmail("");
    setClientPhone("");
    setVehicleId("");
    setPickupAt("");
    setReturnAt("");
    setPickupLocation("");
    setReturnLocation("");
    setNotes("");
  };

  const handleClose = () => {
    onClose();
  };
  const discardDraft = () => {
    quotationDraft.clear();
    reset();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedVehicle || !pickupAt || !returnAt || new Date(returnAt) <= new Date(pickupAt)) {
      toast.error(APP_MESSAGES.toastChooseAVehicleAndAValidPickupAndReturnTime);
      return;
    }
    setSaving(true);
    try {
      const quotation = await quotationsApi.create({
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        ...(clientEmail.trim() ? { client_email: clientEmail.trim() } : {}),
        vehicle_id: selectedVehicle.id,
        pickup_at: new Date(pickupAt).toISOString(),
        scheduled_return_at: new Date(returnAt).toISOString(),
        ...(pickupLocation.trim() ? { pickup_location: pickupLocation.trim() } : {}),
        ...(returnLocation.trim() ? { return_location: returnLocation.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      const url = `${window.location.origin}/portal/${quotation.share_token}`;
      try {
        await copyText(url);
        toast.success(APP_MESSAGES.toastQuotationCreatedAndClientPortalLinkCopied);
      } catch {
        toast.success(APP_MESSAGES.toastQuotationCreatedCopyItsPortalLinkFromTheQuotationsL);
      }
      window.dispatchEvent(new CustomEvent("quotation:created"));
      await onCreated();
      quotationDraft.clear();
      reset();
      handleClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastCouldNotCreateQuotation);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create quotation"
      subtitle="Prepare an offer for a new or existing client"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {quotationDraft.ready && (
          <p className="rounded-ui bg-[var(--color-surface-hover)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
            {quotationDraft.storageAvailable
              ? "Your draft is saved in this browser tab for 24 hours."
              : "Your browser could not save this draft. Keep this window open until you finish."}
          </p>
        )}
        <div className="rounded-ui border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-3.5 flex gap-3">
          <FileText size={18} className="mt-0.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            The client does not need an account yet. The shared link will show the quotation and guide them through the
            next steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="sm:col-span-2">
            <span className={labelClass}>Client name *</span>
            <input
              required
              minLength={2}
              maxLength={255}
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className={inputClass}
              autoComplete="name"
            />
          </label>
          <label>
            <span className={labelClass}>Phone *</span>
            <input
              required
              minLength={7}
              maxLength={50}
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              className={inputClass}
              autoComplete="tel"
            />
          </label>
          <label>
            <span className={labelClass}>Email</span>
            <input
              type="email"
              maxLength={255}
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              className={inputClass}
              autoComplete="email"
            />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>Available vehicle *</span>
          <select
            required
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className={inputClass}
            disabled={loadingVehicles}
          >
            <option value="">{loadingVehicles ? "Loading vehicles…" : "Choose a vehicle"}</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.make} {v.model} · {v.plate_number} · KES {Number(v.daily_rate).toLocaleString()}/day
              </option>
            ))}
          </select>
          {selectedVehicle && (
            <span className="mt-1 block text-xs text-[var(--color-ink-muted)]">
              Price is calculated by the server using the selected vehicle and dates.
            </span>
          )}
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label>
            <span className={labelClass}>Pickup *</span>
            <input
              required
              type="datetime-local"
              value={pickupAt}
              onChange={(e) => setPickupAt(e.target.value)}
              className={inputClass}
            />
          </label>
          <label>
            <span className={labelClass}>Return *</span>
            <input
              required
              type="datetime-local"
              min={pickupAt || undefined}
              value={returnAt}
              onChange={(e) => setReturnAt(e.target.value)}
              className={inputClass}
            />
          </label>
          <label>
            <span className={labelClass}>Pickup location</span>
            <input
              maxLength={255}
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className={inputClass}
            />
          </label>
          <label>
            <span className={labelClass}>Return location</span>
            <input
              maxLength={255}
              value={returnLocation}
              onChange={(e) => setReturnLocation(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>Notes for the client</span>
          <textarea
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={`${inputClass} resize-y`}
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={discardDraft}
            disabled={saving}
            className="px-4 py-2.5 rounded-ui border border-[var(--color-surface-border)] text-sm font-semibold text-[var(--color-ink-muted)]"
          >
            Discard draft
          </button>
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="px-4 py-2.5 rounded-ui border border-[var(--color-surface-border)] text-sm font-semibold text-[var(--color-ink-muted)]"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={saving || loadingVehicles || !vehicles.length}
            className="px-4 py-2.5 rounded-ui bg-[var(--color-primary)] text-white text-sm font-bold disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {saving ? "Creating…" : "Create and copy link"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
