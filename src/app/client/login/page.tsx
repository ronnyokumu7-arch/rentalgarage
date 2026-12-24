// src/app/client/login/page.tsx
// Client portal sign-in: always email + password + an emailed code (like staff and partners).
//   /client/login?tenant_id=…  → the agency's own link: the same sign-in with that agency shown and picked.
//   /client/login              → the agency this device last used, if any, picked the same way.
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import FormAlert from "@/components/auth/FormAlert";
import AgencyBadge from "@/components/client-portal/login/AgencyBadge";
import SharedLoginFlow from "@/components/client-portal/login/SharedLoginFlow";
import { CLIENT_TENANT_KEY } from "@/context/ClientAuthProvider";
import { useAgencyBrand } from "@/hooks/client-portal/useAgencyBrand";
import { useSiteBrand } from "@/context/site-brand";
import { isPlatformSite } from "@/lib/site-brand";

const REASONS: Record<string, string> = {
  session_expired: "Your session has ended. Please sign in again.",
};

function parseTenantId(value: string | null): number | null {
  const id = value ? Number.parseInt(value, 10) : NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
}

function ClientLoginContent() {
  const params = useSearchParams();
  const linkTenantId = parseTenantId(params.get("tenant_id"));
  const reason = REASONS[params.get("reason") ?? ""];

  // localStorage is read after mount only (server and first client render must match).
  const [storedTenantId, setStoredTenantId] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [useShared, setUseShared] = useState(false);
  useEffect(() => {
    setStoredTenantId(parseTenantId(localStorage.getItem(CLIENT_TENANT_KEY)));
    setMounted(true);
  }, []);

  const tenantId = useShared ? null : (linkTenantId ?? storedTenantId);
  const { brand, notFound } = useAgencyBrand(tenantId);

  const useAnotherAccount = () => {
    localStorage.removeItem(CLIENT_TENANT_KEY);
    setStoredTenantId(null);
    setUseShared(true);
  };

  // On an agency's own address (e.g. app.royride.com) the page carries that agency's name and mark.
  const site = useSiteBrand();
  const onAgencySite = !isPlatformSite(site);
  const title = tenantId && brand ? `${brand.name} Portal` : onAgencySite ? `${site.name} Portal` : "Client Portal";

  return (
    <AuthCard
      icon={Lock}
      title={title}
      subtitle="Sign in to manage your bookings and drivers."
      footer={<p>First time here? Open the invite your agency emailed you to set your password.</p>}
    >
      {reason && (
        <div className="mb-5">
          <FormAlert tone="info">{reason}</FormAlert>
        </div>
      )}

      {!mounted && !linkTenantId ? null : (
        <div className="space-y-4">
          {tenantId && notFound && (
            <FormAlert tone="warning">
              We couldn&apos;t find that agency&apos;s login page. You can sign in here instead.
            </FormAlert>
          )}
          {tenantId && brand && !notFound && (
            <div className="space-y-1.5">
              <AgencyBadge name={brand.name} logoUrl={brand.logo_url} />
              <p className="text-right text-xs text-ink-subtle">
                Not with {brand.name}?{" "}
                <button type="button" onClick={useAnotherAccount} className="text-primary font-semibold hover:underline">
                  Sign in without it
                </button>
              </p>
            </div>
          )}
          <SharedLoginFlow key={tenantId ?? "any"} preferTenantId={notFound ? null : tenantId} />
        </div>
      )}
    </AuthCard>
  );
}

export default function ClientLoginPage() {
  return (
    <Suspense fallback={null}>
      <ClientLoginContent />
    </Suspense>
  );
}
