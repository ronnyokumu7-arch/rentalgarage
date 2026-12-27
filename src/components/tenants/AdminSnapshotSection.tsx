// src/components/tenants/AdminSnapshotSection.tsx
import {
  User,
  Envelope as Mail,
  Phone,
  Shield,
  WarningCircle as AlertCircle,
  NotePencil as Edit3,
} from "@phosphor-icons/react/ssr";
import { displayPhone as formatPhone } from "@/lib/phone";
import type { Tenant } from "@/lib/types";

interface AdminSnapshotSectionProps {
  tenant: Tenant;
  onChangeEmailClick: () => void;
}

export function AdminSnapshotSection({ tenant, onChangeEmailClick }: AdminSnapshotSectionProps) {
  // Calculate days since last email change
  const getEmailChangeInfo = () => {
    if (!tenant.admin_email_changed_at) return null;

    const changeDate = new Date(tenant.admin_email_changed_at);
    const now = new Date();
    const daysSince = Math.floor((now.getTime() - changeDate.getTime()) / (1000 * 60 * 60 * 24));

    return {
      date: changeDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      daysSince,
    };
  };

  const emailChangeInfo = getEmailChangeInfo();

  // ✅ STRICT: Use only the denormalized admin snapshot (synced from the User table).
  // This ensures we display the actual administrator's personal details, not the business profile.
  const displayName = tenant.admin_name || "—";
  const displayEmail = tenant.admin_email || tenant.email || "—"; // Fallback to base tenant email only as a safety net
  const displayPhone = tenant.admin_phone ? formatPhone(tenant.admin_phone) : "—";

  return (
    <div className="bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/30">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-ui bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Shield size={18} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">Administrator Account</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">Primary workspace contact</p>
          </div>
        </div>

        {/* Premium Outline Button */}
        <button
          onClick={onChangeEmailClick}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-1.5 rounded-ui text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 transition-colors"
        >
          <Edit3 size={14} aria-hidden="true" />
          Change email
        </button>
      </div>

      {/* Body */}
      <div className="p-6 flex-1 flex flex-col gap-5">
        {/* Admin Details Grid */}
        <div className="space-y-4">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-widest flex items-center gap-1.5">
              <User size={12} aria-hidden="true" /> Full Name
            </label>
            <p className="text-sm font-semibold text-[var(--color-ink)] truncate">{displayName}</p>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-widest flex items-center gap-1.5">
              <Mail size={12} aria-hidden="true" /> Email Address
            </label>
            <p className="text-sm font-semibold text-[var(--color-ink)] break-all">{displayEmail}</p>
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-widest flex items-center gap-1.5">
              <Phone size={12} aria-hidden="true" /> Phone Number
            </label>
            <p className="text-sm font-semibold text-[var(--color-ink)]">{displayPhone}</p>
          </div>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Audit Trail Info */}
        {emailChangeInfo && (
          <div className="pt-4 border-t border-[var(--color-surface-border)]">
            <div className="flex items-start gap-2 p-3 rounded-ui bg-warning-bg border border-warning-border">
              <AlertCircle size={14} className="text-warning-text flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-2xs font-bold text-warning-text">
                  Last changed: {emailChangeInfo.date} ({emailChangeInfo.daysSince}d ago)
                </p>
                <p className="text-2xs text-warning-text/80 leading-relaxed">
                  24-hour cooldown enforced between changes for security.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
