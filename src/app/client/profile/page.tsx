// src/app/client/profile/page.tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  User,
  Lock,
  Envelope,
  Phone,
  IdentificationCard,
  MapPin,
  Buildings,
  UsersThree,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react";

import { useClientAuth } from "@/context/ClientAuthProvider";
import { clientsApi, type PortalProfileUpdate } from "@/lib/api/clients";
import Modal from "@/components/ui/Modal";

type FormState = {
  email: string;
  residential_address: string;
  work_address: string;
  next_of_kin_name: string;
  next_of_kin_phone: string;
};

const EDITABLE_FIELDS = [
  "email",
  "residential_address",
  "work_address",
  "next_of_kin_name",
  "next_of_kin_phone",
] as const;

const inputClass =
  "w-full px-3 py-2.5 rounded-lg border border-surface-border bg-bg text-ink placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm";

const labelClass =
  "block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5";

export default function ClientProfilePage() {
  const { client, changePassword, updateClient } = useClientAuth();

  // ── Profile form ───────────────────────────────────────────────────────────
  const [form, setForm] = useState<FormState>({
    email: client?.email ?? "",
    residential_address: client?.residential_address ?? "",
    work_address: client?.work_address ?? "",
    next_of_kin_name: client?.next_of_kin_name ?? "",
    next_of_kin_phone: client?.next_of_kin_phone ?? "",
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // ── Password modal ─────────────────────────────────────────────────────────
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  if (!client) return null;

  // Only fields that actually changed are sent.
  const changedFields = EDITABLE_FIELDS.filter(
    (f) => form[f].trim() !== (client[f] ?? "")
  );
  const isDirty = changedFields.length > 0;

  const setField = (field: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setProfileError("");
    setProfileSuccess("");
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    const payload: PortalProfileUpdate = {};
    for (const f of changedFields) {
      payload[f] = form[f].trim() || null; // empty → clear the value
    }

    setIsSavingProfile(true);
    try {
      const updated = await clientsApi.updateMyProfile(payload);
      updateClient(updated);
      setForm({
        email: updated.email ?? "",
        residential_address: updated.residential_address ?? "",
        work_address: updated.work_address ?? "",
        next_of_kin_name: updated.next_of_kin_name ?? "",
        next_of_kin_phone: updated.next_of_kin_phone ?? "",
      });
      setProfileSuccess("Your details have been updated.");
    } catch (err: any) {
      const message = err?.response?.data?.message;
      setProfileError(
        typeof message === "string" && message
          ? message
          : "We couldn't save your changes. Please check the details and try again."
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword.length > 128) {
      setPasswordError("Password must be 128 characters or fewer.");
      return;
    }

    setIsSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPasswordSuccess("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setIsPasswordModalOpen(false);
        setPasswordSuccess("");
      }, 2000);
    } catch (err: any) {
      const message = err?.response?.data?.message;
      setPasswordError(
        typeof message === "string" && message
          ? message
          : "Failed to update password. Please check your current password."
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  const closePasswordModal = () => {
    setIsPasswordModalOpen(false);
    setPasswordError("");
    setPasswordSuccess("");
  };

  return (
    <div className="space-y-6 pb-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-ink font-display tracking-tight">
          Account Settings
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Manage your contact details and security settings.
        </p>
      </div>

      {/* Locked identity details */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface rounded-2xl border border-surface-border shadow-card overflow-hidden"
      >
        <div className="p-5 border-b border-surface-border bg-bg/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-brand flex items-center justify-center text-white font-bold text-xl shadow-md">
            {(client.full_name || "C").charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-bold text-ink font-display text-lg">
              {client.full_name || "Client"}
            </h2>
            <p className="text-xs text-ink-muted">Client Account</p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <InfoRow
            icon={<Phone size={20} className="text-ink-muted" weight="bold" />}
            label="Phone Number"
            value={client.phone || "Not provided"}
          />
          <InfoRow
            icon={<IdentificationCard size={20} className="text-ink-muted" weight="bold" />}
            label="ID Number"
            value={client.id_number || "Not provided"}
          />
          <InfoRow
            icon={<User size={20} className="text-ink-muted" weight="bold" />}
            label="Driving Arrangement"
            value={formatArrangement(client.driving_arrangement)}
          />
        </div>

        <div className="px-6 pb-5">
          <p className="text-xs text-ink-muted bg-bg/50 border border-surface-border-subtle rounded-lg px-3 py-2">
            Your name, phone number, ID number and driving details can only be changed by your
            agency. Contact them if any of these need updating.
          </p>
        </div>
      </motion.div>

      {/* Editable contact details */}
      <motion.form
        onSubmit={handleProfileSave}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-surface rounded-2xl border border-surface-border shadow-card overflow-hidden"
      >
        <div className="p-5 border-b border-surface-border bg-bg/50">
          <h3 className="font-bold text-ink font-display text-base">Contact Details</h3>
          <p className="text-xs text-ink-muted mt-0.5">You can update these yourself.</p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className={labelClass} htmlFor="email">
              <Envelope size={12} className="inline mr-1 -mt-0.5" weight="bold" />
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              placeholder="you@example.com"
              maxLength={255}
              autoComplete="email"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="residential_address">
              <MapPin size={12} className="inline mr-1 -mt-0.5" weight="bold" />
              Residential Address
            </label>
            <textarea
              id="residential_address"
              value={form.residential_address}
              onChange={(e) => setField("residential_address", e.target.value)}
              rows={2}
              maxLength={500}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="work_address">
              <Buildings size={12} className="inline mr-1 -mt-0.5" weight="bold" />
              Work Address
            </label>
            <textarea
              id="work_address"
              value={form.work_address}
              onChange={(e) => setField("work_address", e.target.value)}
              rows={2}
              maxLength={500}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="next_of_kin_name">
              <UsersThree size={12} className="inline mr-1 -mt-0.5" weight="bold" />
              Next of Kin Name
            </label>
            <input
              id="next_of_kin_name"
              type="text"
              value={form.next_of_kin_name}
              onChange={(e) => setField("next_of_kin_name", e.target.value)}
              maxLength={255}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="next_of_kin_phone">
              <Phone size={12} className="inline mr-1 -mt-0.5" weight="bold" />
              Next of Kin Phone
            </label>
            <input
              id="next_of_kin_phone"
              type="tel"
              value={form.next_of_kin_phone}
              onChange={(e) => setField("next_of_kin_phone", e.target.value)}
              maxLength={50}
              className={inputClass}
            />
          </div>

          {profileError && (
            <div className="md:col-span-2 p-3 rounded-lg bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-center gap-2">
              <WarningCircle size={16} weight="fill" /> {profileError}
            </div>
          )}
          {profileSuccess && (
            <div className="md:col-span-2 p-3 rounded-lg bg-success-bg border border-success-border text-success-text text-xs font-medium flex items-center gap-2">
              <CheckCircle size={16} weight="fill" /> {profileSuccess}
            </div>
          )}
        </div>

        <div className="px-6 pb-6 flex justify-end">
          <button
            type="submit"
            disabled={!isDirty || isSavingProfile}
            className="btn-primary px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSavingProfile ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </motion.form>

      {/* Security Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-surface rounded-2xl border border-surface-border shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary-muted flex items-center justify-center">
            <Lock size={20} className="text-primary" weight="bold" />
          </div>
          <div>
            <h3 className="font-bold text-ink font-display text-base">Password & Security</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Last login:{" "}
              {client.last_login_at ? new Date(client.last_login_at).toLocaleString() : "Never"}
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsPasswordModalOpen(true)}
          className="btn-outline px-4 py-2 rounded-lg text-sm font-semibold"
        >
          Change Password
        </button>
      </motion.div>

      {/* Change Password Modal */}
      <Modal
        open={isPasswordModalOpen}
        onClose={closePasswordModal}
        title="Change Password"
        subtitle="Ensure your account is secure by using a strong, unique password."
        size="sm"
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className={labelClass}>Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          {passwordError && (
            <div className="p-3 rounded-lg bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-center gap-2">
              <WarningCircle size={16} weight="fill" /> {passwordError}
            </div>
          )}
          {passwordSuccess && (
            <div className="p-3 rounded-lg bg-success-bg border border-success-border text-success-text text-xs font-medium flex items-center gap-2">
              <CheckCircle size={16} weight="fill" /> {passwordSuccess}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closePasswordModal}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-ink-muted hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingPassword}
              className="btn-primary px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
            >
              {isSavingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ─── Helper Components ───────────────────────────────────────────────────────
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-0.5">
          {label}
        </p>
        <p className="text-sm text-ink font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

function formatArrangement(arrangement: string | null) {
  switch (arrangement) {
    case "self_drive":
      return "Self Drive";
    case "own_driver":
      return "Own Driver";
    case "chauffeur":
      return "Chauffeur";
    default:
      return "Pending Selection";
  }
}
