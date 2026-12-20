// src/app/client/setup/page.tsx
"use client";

import { useState, useEffect, FormEvent, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clientsApi } from "@/lib/api/clients";
import {
  UserPlus,
  Lock,
  IdentificationCard,
  WarningCircle,
  CheckCircle,
} from "@phosphor-icons/react";

function PortalSetupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token");
  const clientIdParam = searchParams.get("client_id");
  const tenantIdParam = searchParams.get("tenant_id");

  const clientId = clientIdParam ? parseInt(clientIdParam, 10) : NaN;
  const tenantId = tenantIdParam ? parseInt(tenantIdParam, 10) : NaN;
  const isValidLink = !!token && Number.isInteger(clientId) && Number.isInteger(tenantId);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDone, setIsDone] = useState(false);

  const loginHref = Number.isInteger(tenantId)
    ? `/client/login?tenant_id=${tenantId}`
    : "/client/login";

  // After activation, forward to login (agency badge pre-filled).
  useEffect(() => {
    if (!isDone) return;
    const t = setTimeout(() => router.push(loginHref), 2500);
    return () => clearTimeout(t);
  }, [isDone, router, loginHref]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password.length > 128) {
      setError("Password must be 128 characters or fewer.");
      return;
    }

    setIsLoading(true);
    try {
      await clientsApi.setupPortal({
        token: token as string,
        client_id: clientId,
        tenant_id: tenantId,
        identifier: identifier.trim(),
        password,
      });
      localStorage.setItem("rm_tenant_id", String(tenantId));
      setIsDone(true);
    } catch (err: any) {
      const data = err?.response?.data;
      const detail = data?.message || (typeof data?.detail === "string" ? data.detail : null);
      setError(detail || "Setup failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Invalid / incomplete link ──────────────────────────────────────────────
  if (!isValidLink) {
    return (
      <div className="force-light min-h-screen flex items-center justify-center p-4 bg-bg">
        <div className="w-full max-w-md bg-surface rounded-2xl shadow-card p-8 border border-surface-border text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-danger-bg mb-4">
            <WarningCircle size={24} className="text-danger" weight="fill" />
          </div>
          <h1 className="text-xl font-bold text-ink-primary tracking-tight mb-2">Invalid Setup Link</h1>
          <p className="text-sm text-ink-muted mb-6">
            This link is missing information or has expired. Contact your agency for a new invite.
          </p>
          <Link
            href="/client/login"
            className="btn-primary inline-block w-full py-2.5 rounded-lg font-semibold text-sm"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if (isDone) {
    return (
      <div className="force-light min-h-screen flex items-center justify-center p-4 bg-bg">
        <div className="w-full max-w-md bg-surface rounded-2xl shadow-card p-8 border border-surface-border text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-success-bg mb-4">
            <CheckCircle size={24} className="text-success" weight="fill" />
          </div>
          <h1 className="text-xl font-bold text-ink-primary tracking-tight mb-2">Account Activated</h1>
          <p className="text-sm text-ink-muted mb-6">
            Your portal account is ready. Taking you to the login page…
          </p>
          <Link
            href={loginHref}
            className="btn-primary inline-block w-full py-2.5 rounded-lg font-semibold text-sm"
          >
            Continue to Login
          </Link>
        </div>
      </div>
    );
  }

  // ── Setup form ─────────────────────────────────────────────────────────────
  return (
    <div className="force-light min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="w-full max-w-md bg-surface rounded-2xl shadow-card p-8 border border-surface-border">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary-muted mb-4">
            <UserPlus size={24} className="text-primary" weight="fill" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary tracking-tight">Complete Your Setup</h1>
          <p className="text-ink-muted mt-2 text-sm">
            Verify your identity to activate your client portal account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Phone Number or ID Number
            </label>
            <div className="relative">
              <IdentificationCard
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                weight="bold"
              />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. +2547... or ID Number"
                maxLength={100}
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-surface-border bg-surface text-ink-primary placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Create Password
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                weight="bold"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                maxLength={128}
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-surface-border bg-surface text-ink-primary placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                weight="bold"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                maxLength={128}
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-surface-border bg-surface text-ink-primary placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm"
                required
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-start gap-2">
              <WarningCircle size={16} weight="fill" className="shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Activating...
              </>
            ) : (
              <>
                Activate Account <CheckCircle size={18} weight="bold" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center space-y-2">
          <p className="text-xs text-ink-subtle">
            Already activated?{" "}
            <Link href={loginHref} className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
          <p className="text-xs text-ink-subtle">Having trouble? Contact your agency administrator.</p>
        </div>
      </div>
    </div>
  );
}

export default function PortalSetupPage() {
  return (
    <Suspense fallback={null}>
      <PortalSetupForm />
    </Suspense>
  );
}
