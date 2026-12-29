// src/components/dashboard/SoftLockBanner.tsx
"use client";

import { useState, useEffect } from "react";
import { Warning as AlertTriangle, Info, ArrowSquareOut as ExternalLink, X } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

interface SoftLockBannerProps {
  outstandingBalance: string;
  daysUntilLock: number | null;
  /**
   * ✅ BILLING-MODE HONESTY: true = PAYG tenant (commission leverage applies),
   * false = subscription/trial tenant (legacy debt only, no operational lock,
   * but debt must be settled before any plan transition).
   * Defaults to true for backward compatibility with existing callers.
   */
  isPayg?: boolean;
}

const SNOOZE_KEY = "commission_banner_snoozed_until";
const SNOOZE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export default function SoftLockBanner({ outstandingBalance, daysUntilLock, isPayg = true }: SoftLockBannerProps) {
  const [isSnoozed, setIsSnoozed] = useState(false);

  const balance = parseFloat(outstandingBalance);
  // ✅ Only PAYG tenants can ever be operationally locked (scope gate on backend).
  const isLocked = isPayg && daysUntilLock !== null && daysUntilLock <= 0;

  // ✅ Check localStorage on mount
  useEffect(() => {
    const snoozedUntil = localStorage.getItem(SNOOZE_KEY);
    if (snoozedUntil) {
      const snoozeTime = parseInt(snoozedUntil, 10);
      if (Date.now() < snoozeTime) {
        setIsSnoozed(true);
      } else {
        localStorage.removeItem(SNOOZE_KEY);
      }
    }
  }, []);

  const handleSnooze = () => {
    const snoozeUntil = Date.now() + SNOOZE_DURATION_MS;
    localStorage.setItem(SNOOZE_KEY, snoozeUntil.toString());
    setIsSnoozed(true);
  };

  // ✅ Don't render if balance is zero
  if (balance <= 0) return null;

  // ✅ Don't render if snoozed AND not locked (locked state is never snoozeable)
  if (isSnoozed && !isLocked) return null;

  // ✅ BRANCH: PAYG (grace/lock countdown) vs Subscription (legacy debt settle)
  if (!isPayg) {
    // ─── SUBSCRIPTION TENANT WITH LEGACY DEBT ───────────────────────────
    // Calm, informative, no countdown framing. Their operations are NOT limited.
    // The debt must be settled before any plan transition (enforced on backend).
    return (
      <div className="p-4 rounded-ui border relative bg-info-bg border-info-border text-ink-primary">
        <button
          onClick={handleSnooze}
          className="absolute top-3 right-3 p-1 rounded-ui text-ink-muted hover:bg-surface-hover hover:text-ink-primary transition-colors"
          title="Dismiss for 24 hours"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-info-text" aria-hidden="true" />
          <div className="flex-1">
            <h3 className="text-sm font-bold mb-1">Outstanding Balance from Previous Period</h3>
            <p className="text-xs leading-relaxed mb-3 text-ink-secondary">
              You have KES {balance.toLocaleString()} in unpaid platform commission from a previous billing period. Your
              operations are unaffected, but this balance must be settled before you can change your subscription plan.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/commission/pay" className={buttonClass({ variant: "secondary", size: "sm" })}>
                Settle Now <ExternalLink size={12} aria-hidden="true" />
              </Link>
              <button
                onClick={handleSnooze}
                className="text-xs font-semibold text-ink-muted underline hover:text-ink-primary hover:no-underline transition-colors"
              >
                Remind me later
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── PAYG TENANT — countdown / locked state ───────────────────────────
  const urgency = isLocked ? "urgent" : "warning";

  return (
    <div
      className={`p-4 rounded-ui border relative text-ink-primary ${
        urgency === "urgent" ? "bg-danger-bg border-danger-border" : "bg-warning-bg border-warning-border"
      }`}
    >
      {/* ✅ X close button (top-right, only for warning state) */}
      {!isLocked && (
        <button
          onClick={handleSnooze}
          className="absolute top-3 right-3 p-1 rounded-ui text-ink-muted hover:bg-surface-hover hover:text-ink-primary transition-colors"
          title="Dismiss for 24 hours"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      <div className="flex items-start gap-3">
        <AlertTriangle
          className={`w-5 h-5 flex-shrink-0 mt-0.5 ${urgency === "urgent" ? "text-danger-text" : "text-warning-text"}`}
          aria-hidden="true"
        />
        <div className="flex-1">
          <h3 className="text-sm font-bold mb-1">
            {urgency === "urgent" ? "Payment Overdue — Operations Limited" : "Outstanding Commission Balance"}
          </h3>
          <p className="text-xs leading-relaxed mb-3 text-ink-secondary">
            {urgency === "urgent"
              ? `You owe KES ${balance.toLocaleString()} in platform commission. Your account is currently in view-only mode. Pay now to unlock contracts, invoices, and vehicle management.`
              : `You have KES ${balance.toLocaleString()} in unpaid commission${
                  daysUntilLock !== null
                    ? ` (${daysUntilLock} day${daysUntilLock !== 1 ? "s" : ""} until operations are limited)`
                    : ""
                }. Pay at your convenience to avoid service interruption.`}
          </p>
          <div className="flex items-center gap-3">
            <Link href="/commission/pay" className={buttonClass({ variant: "secondary", size: "sm" })}>
              Pay Now <ExternalLink size={12} aria-hidden="true" />
            </Link>
            {/* ✅ "Remind me later" link (only for warning state) */}
            {!isLocked && (
              <button
                onClick={handleSnooze}
                className="text-xs font-semibold text-ink-muted underline hover:text-ink-primary hover:no-underline transition-colors"
              >
                Remind me later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
