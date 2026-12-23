// src/app/client/drivers/page.tsx
"use client";

import { useState, useEffect, useCallback, FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Plus,
  Trash,
  PencilSimple,
  IdentificationCard,
  Phone,
  Envelope,
  CheckCircle,
  WarningCircle,
  Clock,
  LinkSimple,
  Copy,
  Check,
  WhatsappLogo,
} from "@phosphor-icons/react";

import { useClientAuth } from "@/context/ClientAuthProvider";
import {
  clientsApi,
  type PortalDriver,
  type PortalDriverCreate,
  type PortalDriverUpdate,
  type PortalVerificationLink,
} from "@/lib/api/clients";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE, type StatusInfo } from "@/lib/status";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

// ─── Shared styles ───────────────────────────────────────────────────────────
const inputClass =
  "w-full px-3 py-2.5 rounded-ui border border-surface-border bg-bg text-ink placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed";
const labelClass = "block text-2xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5";

const errorMessage = (err: any, fallback: string): string => {
  const message = err?.response?.data?.message;
  return typeof message === "string" && message ? message : fallback;
};

type FormState = {
  full_name: string;
  phone: string;
  email: string;
  id_number: string;
  dl_number: string;
  dl_expiry: string;
  dl_issued_date: string;
};

const emptyForm: FormState = {
  full_name: "",
  phone: "",
  email: "",
  id_number: "",
  dl_number: "",
  dl_expiry: "",
  dl_issued_date: "",
};

const isoDay = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

// ─── Page ────────────────────────────────────────────────────────────────────
export default function ClientDriversPage() {
  const { client } = useClientAuth();

  const [drivers, setDrivers] = useState<PortalDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Add / edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PortalDriver | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Verification link modal
  const [linkInfo, setLinkInfo] = useState<{ driver: PortalDriver; link: PortalVerificationLink } | null>(null);
  const [requestingId, setRequestingId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState("");

  // Remove confirmation
  const [removeTarget, setRemoveTarget] = useState<PortalDriver | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  // `silent` re-reads (live changes, returning to the tab) keep the page as it is.
  const loadDrivers = useCallback((silent = false) => {
    if (!silent) {
      setLoading(true);
      setLoadError("");
    }
    clientsApi
      .getMyDrivers()
      .then(setDrivers)
      .catch((err) => {
        console.error("Failed to load drivers:", err);
        if (!silent) setLoadError(errorMessage(err, "We couldn't load your drivers. Please try again."));
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (client) loadDrivers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.id, loadDrivers]);

  // Paused while the add/edit form is open.
  useLiveRefresh(loadDrivers, Boolean(client) && !formOpen, ["drivers"]);

  // ── Add / edit ─────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (driver: PortalDriver) => {
    setEditing(driver);
    setForm({
      full_name: driver.full_name,
      phone: driver.phone,
      email: driver.email ?? "",
      id_number: "", // masked on the server; blank = keep
      dl_number: "",
      dl_expiry: driver.dl_expiry ?? "",
      dl_issued_date: driver.dl_issued_date ?? "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setFormError("");
  };

  const setField = (field: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setFormError("");
  };

  const isLocked =
    !!editing && (editing.verification_status === "under_review" || editing.verification_status === "verified");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      if (editing) {
        const payload: PortalDriverUpdate = {};
        const t = (v: string) => v.trim();

        if (t(form.email) !== (editing.email ?? "")) payload.email = t(form.email) || null;

        if (!isLocked) {
          if (t(form.full_name) !== editing.full_name) payload.full_name = t(form.full_name);
          if (t(form.phone) !== editing.phone) payload.phone = t(form.phone);
          if (t(form.id_number)) payload.id_number = t(form.id_number);
          if (t(form.dl_number)) payload.dl_number = t(form.dl_number);
          if (form.dl_expiry !== (editing.dl_expiry ?? "")) payload.dl_expiry = form.dl_expiry || null;
          if (form.dl_issued_date !== (editing.dl_issued_date ?? ""))
            payload.dl_issued_date = form.dl_issued_date || null;
        }

        if (Object.keys(payload).length === 0) {
          closeForm();
          return;
        }
        const updated = await clientsApi.updateMyDriver(editing.id, payload);
        setDrivers((list) => list.map((d) => (d.id === updated.id ? updated : d)));
      } else {
        const payload: PortalDriverCreate = {
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          id_number: form.id_number.trim(),
          dl_number: form.dl_number.trim(),
        };
        if (form.email.trim()) payload.email = form.email.trim();
        if (form.dl_expiry) payload.dl_expiry = form.dl_expiry;
        if (form.dl_issued_date) payload.dl_issued_date = form.dl_issued_date;

        const created = await clientsApi.createMyDriver(payload);
        setDrivers((list) => [created, ...list]);
      }
      closeForm();
    } catch (err: any) {
      setFormError(errorMessage(err, "We couldn't save this driver. Please check the details and try again."));
    } finally {
      setSaving(false);
    }
  };

  // ── Verification link ──────────────────────────────────────────────────────
  const handleRequestVerification = async (driver: PortalDriver) => {
    setActionError("");
    setRequestingId(driver.id);
    try {
      const link = await clientsApi.requestMyDriverVerification(driver.id);
      setCopied(false);
      setLinkInfo({ driver, link });
      // Status is now "sent": reflect it without a full reload.
      setDrivers((list) =>
        list.map((d) => (d.id === driver.id ? { ...d, verification_status: "sent", rejection_notes: null } : d))
      );
    } catch (err: any) {
      setActionError(errorMessage(err, "We couldn't create the verification link. Please try again."));
    } finally {
      setRequestingId(null);
    }
  };

  const copyLink = async () => {
    if (!linkInfo) return;
    try {
      await navigator.clipboard.writeText(linkInfo.link.verification_link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const whatsappHref = linkInfo
    ? `https://wa.me/?text=${encodeURIComponent(
        `Hi ${linkInfo.driver.full_name.split(" ")[0]}, please open this link on your phone to verify your identity (takes about a minute): ${linkInfo.link.verification_link}`
      )}`
    : "#";

  // ── Remove ─────────────────────────────────────────────────────────────────
  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoveError("");
    setRemoving(true);
    try {
      await clientsApi.removeMyDriver(removeTarget.id);
      setDrivers((list) => list.filter((d) => d.id !== removeTarget.id));
      setRemoveTarget(null);
    } catch (err: any) {
      setRemoveError(errorMessage(err, "We couldn't remove this driver. Please try again."));
    } finally {
      setRemoving(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink font-display tracking-tight">My Drivers</h1>
          <p className="text-sm text-ink-muted mt-1">
            Add your own drivers. Your agency verifies each one before they can drive.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-ui text-sm font-semibold"
        >
          <Plus size={18} weight="bold" />
          Add Driver
        </button>
      </div>

      {/* Errors */}
      {loadError && (
        <div className="p-4 rounded-ui bg-danger-bg border border-danger-border text-danger-text text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" /> {loadError}
          </span>
          <button
            onClick={() => loadDrivers()}
            className="px-3 py-1.5 rounded-ui text-xs font-semibold bg-surface border border-surface-border hover:bg-surface-hover transition-colors"
          >
            Retry
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded-ui bg-danger-bg border border-danger-border text-danger-text text-sm flex items-center gap-2">
          <WarningCircle size={18} weight="fill" /> {actionError}
        </div>
      )}

      {/* List / empty state */}
      {drivers.length === 0 && !loadError ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface rounded-ui border border-surface-border shadow-card p-12 flex flex-col items-center justify-center text-center"
        >
          <div className="w-16 h-16 rounded-ui bg-primary-muted flex items-center justify-center mb-4">
            <Users size={32} className="text-primary" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-bold text-ink font-display mb-2">No drivers yet</h3>
          <p className="text-sm text-ink-muted max-w-md mb-6">
            Add the people who will drive for you. Once your agency verifies them, you can book vehicles with them as
            the driver.
          </p>
          <button
            onClick={openAdd}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-ui text-sm font-semibold"
          >
            <Plus size={16} weight="bold" /> Add Your First Driver
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {drivers.map((driver) => (
              <DriverCard
                key={driver.id}
                driver={driver}
                isRequesting={requestingId === driver.id}
                onEdit={() => openEdit(driver)}
                onRequestVerification={() => handleRequestVerification(driver)}
                onRemove={() => {
                  setRemoveError("");
                  setRemoveTarget(driver);
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add / Edit modal */}
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Edit Driver" : "Add Driver"}
        subtitle={
          editing
            ? "Update your driver's details."
            : "Enter the driver's details exactly as they appear on their ID and licence."
        }
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {isLocked && (
            <div className="p-3 rounded-ui bg-bg border border-surface-border text-xs text-ink-muted">
              This driver is {editing?.verification_status === "verified" ? "verified" : "under review"}. Only the email
              can be changed here. Contact your agency to change anything else.
            </div>
          )}
          {editing && !isLocked && (
            <div className="p-3 rounded-ui bg-bg border border-surface-border text-xs text-ink-muted">
              Changing the name, ID number or licence number clears this driver's documents and verification, and they
              will need to be verified again.
            </div>
          )}

          <div>
            <label className={labelClass} htmlFor="d_full_name">
              Full Name
            </label>
            <input
              id="d_full_name"
              type="text"
              value={form.full_name}
              onChange={(e) => setField("full_name", e.target.value)}
              required
              minLength={2}
              maxLength={150}
              disabled={isLocked}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass} htmlFor="d_phone">
                Phone
              </label>
              <input
                id="d_phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                required
                minLength={7}
                maxLength={30}
                disabled={isLocked}
                placeholder="+2547..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d_email">
                Email (optional)
              </label>
              <input
                id="d_email"
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                maxLength={150}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass} htmlFor="d_id_number">
                ID Number
              </label>
              <input
                id="d_id_number"
                type="text"
                value={form.id_number}
                onChange={(e) => setField("id_number", e.target.value)}
                required={!editing}
                minLength={4}
                maxLength={50}
                disabled={isLocked}
                placeholder={editing ? `${editing.id_number_masked ?? "On file"} — leave blank to keep` : ""}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d_dl_number">
                Licence Number
              </label>
              <input
                id="d_dl_number"
                type="text"
                value={form.dl_number}
                onChange={(e) => setField("dl_number", e.target.value)}
                required={!editing}
                minLength={4}
                maxLength={50}
                disabled={isLocked}
                placeholder={editing ? `${editing.dl_number_masked ?? "On file"} — leave blank to keep` : ""}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass} htmlFor="d_dl_issued">
                Licence Issued (optional)
              </label>
              <input
                id="d_dl_issued"
                type="date"
                value={form.dl_issued_date}
                onChange={(e) => setField("dl_issued_date", e.target.value)}
                max={isoDay(-1)}
                disabled={isLocked}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d_dl_expiry">
                Licence Expires (optional)
              </label>
              <input
                id="d_dl_expiry"
                type="date"
                value={form.dl_expiry}
                onChange={(e) => setField("dl_expiry", e.target.value)}
                min={isoDay(1)}
                disabled={isLocked}
                className={inputClass}
              />
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-ui bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-center gap-2">
              <WarningCircle size={16} weight="fill" /> {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 rounded-ui text-sm font-semibold text-ink-muted hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary px-4 py-2 rounded-ui text-sm font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Add Driver"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Verification link modal */}
      <Modal
        open={!!linkInfo}
        onClose={() => setLinkInfo(null)}
        title="Verification Link"
        subtitle={linkInfo ? `Send this to ${linkInfo.driver.full_name}.` : undefined}
        size="md"
      >
        {linkInfo && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              Your driver opens this link on their phone, takes a photo of themselves holding their ID, and submits.
              Your agency then reviews it.
            </p>

            <div className="flex items-center gap-2 p-3 rounded-ui bg-bg border border-surface-border">
              <LinkSimple size={18} className="text-ink-muted shrink-0" weight="bold" />
              <p className="text-xs text-ink font-mono break-all flex-1">{linkInfo.link.verification_link}</p>
            </div>

            <p className="text-xs text-ink-muted">
              Expires {new Date(linkInfo.link.expires_at).toLocaleString()}. Creating a new link replaces this one.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={copyLink}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-ui text-sm font-semibold border border-surface-border bg-surface hover:bg-surface-hover transition-colors"
              >
                {copied ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />}
                {copied ? "Copied" : "Copy Link"}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-ui text-sm font-semibold btn-primary"
              >
                <WhatsappLogo size={16} weight="bold" />
                Send via WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>

      {/* Remove confirmation */}
      <Modal
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title="Remove Driver"
        subtitle={removeTarget ? `Remove ${removeTarget.full_name} from your drivers?` : undefined}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            They will no longer appear in your list. Your agency keeps its records of past bookings.
          </p>
          {removeError && (
            <div className="p-3 rounded-ui bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-center gap-2">
              <WarningCircle size={16} weight="fill" /> {removeError}
            </div>
          )}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => setRemoveTarget(null)}
              className="px-4 py-2 rounded-ui text-sm font-semibold text-ink-muted hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleRemove}
              disabled={removing}
              className="px-4 py-2 rounded-ui text-sm font-semibold bg-danger text-white hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {removing ? "Removing..." : "Remove Driver"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Driver card ─────────────────────────────────────────────────────────────
function DriverCard({
  driver,
  isRequesting,
  onEdit,
  onRequestVerification,
  onRemove,
}: {
  driver: PortalDriver;
  isRequesting: boolean;
  onEdit: () => void;
  onRequestVerification: () => void;
  onRemove: () => void;
}) {
  const badge = getStatusBadge(driver.verification_status);
  const canRequest =
    driver.verification_status === "unverified" ||
    driver.verification_status === "sent" ||
    driver.verification_status === "rejected";
  const requestLabel =
    driver.verification_status === "sent"
      ? "Resend Link"
      : driver.verification_status === "rejected"
        ? "Request Again"
        : "Send Verification Link";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-surface rounded-ui border border-surface-border shadow-card p-5 flex flex-col h-full"
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <div
          className={`w-12 h-12 rounded-full border flex items-center justify-center font-bold text-lg shrink-0 ${AVATAR_TONE[badge.tone]}`}
          title={badge.label}
        >
          {driver.full_name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h3 className="font-bold text-ink font-display text-base leading-tight truncate">{driver.full_name}</h3>
          <StatusBadge {...badge} size="sm" className="mt-1" />
        </div>
      </div>

      {/* Details */}
      <div className="space-y-2.5 mb-4 flex-1">
        <div className="flex items-center gap-2.5 text-sm text-ink-muted">
          <Phone size={16} className="text-ink-subtle shrink-0" weight="bold" />
          <span className="truncate">{driver.phone}</span>
        </div>
        {driver.email && (
          <div className="flex items-center gap-2.5 text-sm text-ink-muted">
            <Envelope size={16} className="text-ink-subtle shrink-0" weight="bold" />
            <span className="truncate">{driver.email}</span>
          </div>
        )}
        <div className="flex items-center gap-2.5 text-sm text-ink-muted">
          <IdentificationCard size={16} className="text-ink-subtle shrink-0" weight="bold" />
          <span className="font-mono text-xs bg-bg px-2 py-0.5 rounded-ui border border-surface-border">
            ID {driver.id_number_masked || "on file"}
          </span>
          <span className="font-mono text-xs bg-bg px-2 py-0.5 rounded-ui border border-surface-border">
            DL {driver.dl_number_masked || "on file"}
          </span>
        </div>
        {driver.dl_expiry && (
          <p className="text-xs text-ink-muted">Licence expires {new Date(driver.dl_expiry).toLocaleDateString()}</p>
        )}

        <p className="text-xs text-ink-muted bg-bg/50 border border-surface-border-subtle rounded-ui px-3 py-2">
          {badge.hint}
        </p>

        {driver.verification_status === "rejected" && driver.rejection_notes && (
          <p className="text-xs text-danger-text bg-danger-bg border border-danger-border rounded-ui px-3 py-2">
            Agency note: {driver.rejection_notes}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {canRequest && (
          <button
            onClick={onRequestVerification}
            disabled={isRequesting}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-ui text-sm font-semibold btn-primary disabled:opacity-50"
          >
            <LinkSimple size={16} weight="bold" />
            {isRequesting ? "Creating link..." : requestLabel}
          </button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onEdit}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-ui text-sm font-medium text-ink border border-surface-border hover:bg-surface-hover transition-colors"
          >
            <PencilSimple size={16} weight="bold" />
            Edit
          </button>
          <button
            onClick={onRemove}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-ui text-sm font-medium text-danger border border-danger-border hover:bg-danger-bg transition-colors"
          >
            <Trash size={16} weight="bold" />
            Remove
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Status presentation ─────────────────────────────────────────────────────
function getStatusBadge(status: PortalDriver["verification_status"]): StatusInfo {
  switch (status) {
    case "verified":
      return {
        label: "Verified",
        tone: "success",
        icon: CheckCircle,
        hint: "Verified by your agency. Ready to drive.",
      };
    case "under_review":
      return {
        label: "Under review",
        tone: "info",
        icon: Clock,
        hint: "Submitted. Your agency is reviewing this driver.",
      };
    case "sent":
      return {
        label: "Awaiting driver",
        tone: "info",
        icon: Clock,
        hint: "Waiting for your driver to complete the selfie check from their link.",
      };
    case "rejected":
      return {
        label: "Rejected",
        tone: "danger",
        icon: WarningCircle,
        hint: "Verification was rejected. Fix the details if needed, then request a new link.",
      };
    default:
      return {
        label: "Not verified",
        tone: "neutral",
        icon: WarningCircle,
        hint: "Send the verification link to your driver to start.",
      };
  }
}
