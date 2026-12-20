// src/app/client/login/page.tsx
"use client";

import { useState, useEffect, FormEvent, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useClientAuth } from "@/context/ClientAuthProvider";
import apiClient from "@/lib/api-client";
import {
  Lock,
  IdentificationCard,
  Building,
  WarningCircle,
} from "@phosphor-icons/react";

function ClientLoginForm() {
  const searchParams = useSearchParams();
  const { login } = useClientAuth();

  const urlTenantId = searchParams.get("tenant_id");

  // ✅ Read localStorage only after mount. Reading it during render made the
  // server HTML differ from the first client render (hydration error).
  const [storedTenantId, setStoredTenantId] = useState<string | null>(null);
  useEffect(() => {
    setStoredTenantId(localStorage.getItem("rm_tenant_id"));
  }, []);

  const tenantId = urlTenantId || storedTenantId || "";
  const isTenantKnown = !!tenantId;

  const [agencyName, setAgencyName] = useState<string | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch agency name if tenant_id is present (falls back to "Agency #X")
  useEffect(() => {
    if (!tenantId) return;
    apiClient
      .get(`/tenants/${tenantId}`, { skipToast: true })
      .then((res) => {
        setAgencyName(res.data?.name || res.data?.brand_name || null);
      })
      .catch(() => {
        setAgencyName(null);
      });
  }, [tenantId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const parsedTenantId = parseInt(tenantId, 10);
    if (isNaN(parsedTenantId)) {
      setError("Missing Agency ID. Use the login link your agency provided.");
      return;
    }

    setIsLoading(true);
    try {
      // Store before login: login() navigates away on success.
      localStorage.setItem("rm_tenant_id", String(parsedTenantId));
      await login(parsedTenantId, identifier, password);
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setError(
        err?.response?.data?.message ||
          (typeof detail === "string" ? detail : null) ||
          "Invalid credentials. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="force-light min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="w-full max-w-md bg-surface rounded-2xl shadow-card p-8 border border-surface-border">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary-muted mb-4">
            <Lock size={24} className="text-primary" weight="fill" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary tracking-tight">
            {agencyName ? `${agencyName} Portal` : "Client Portal"}
          </h1>
          <p className="text-ink-muted mt-2 text-sm">
            Sign in to manage your bookings and drivers.
          </p>
        </div>

        {/* Agency Badge */}
        {isTenantKnown && (
          <div className="mb-5 flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 text-sm font-semibold">
            <Building size={16} weight="bold" />
            <span className="flex-1">
              {agencyName || `Agency #${tenantId}`}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-emerald-600">
              Verified
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-surface-border bg-surface text-ink-primary placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Password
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
                placeholder="Enter your password"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-surface-border bg-surface text-ink-primary placeholder-ink-faint focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all text-sm"
                required
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <WarningCircle size={16} weight="fill" /> {error}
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
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-xs text-ink-subtle">
            First time here?{" "}
            <a href="/client/setup" className="text-primary font-semibold hover:underline">
              Activate your account
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ClientLoginPage() {
  return (
    <Suspense fallback={null}>
      <ClientLoginForm />
    </Suspense>
  );
}
