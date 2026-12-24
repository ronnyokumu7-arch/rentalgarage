// src/app/partner/login/page.tsx
"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Handshake } from "@phosphor-icons/react";
import AuthCard from "@/components/auth/AuthCard";
import FormAlert from "@/components/auth/FormAlert";
import PartnerLoginForm from "@/components/partner/auth/PartnerLoginForm";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { safePartnerRedirect } from "@/lib/partner/routes";
import { useSiteBrand } from "@/context/site-brand";
import { isPlatformSite } from "@/lib/site-brand";

const REASONS: Record<string, string> = {
  session_expired: "Your session has ended. Please sign in again.",
  locked: "Too many wrong passwords, so we signed you out. Try again in 15 minutes, or reset your password.",
};

function PartnerLoginContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { isAuthenticated } = usePartnerAuth();
  const redirectTo = params.get("callbackUrl");
  const reason = REASONS[params.get("reason") ?? ""];
  // On an agency's own address (e.g. app.royride.com) the portal carries that agency's name.
  const site = useSiteBrand();
  const title = isPlatformSite(site) ? "Partner Portal" : `${site.name} Partner Portal`;

  // A saved session (restored silently) skips the form.
  useEffect(() => {
    if (isAuthenticated) router.replace(safePartnerRedirect(redirectTo));
  }, [isAuthenticated, redirectTo, router]);

  return (
    <AuthCard icon={Handshake} title={title} subtitle="Sign in to follow your vehicles and earnings.">
      {reason && (
        <div className="mb-5">
          <FormAlert tone="info">{reason}</FormAlert>
        </div>
      )}
      <PartnerLoginForm redirectTo={redirectTo} />
    </AuthCard>
  );
}

export default function PartnerLoginPage() {
  return (
    <Suspense fallback={null}>
      <PartnerLoginContent />
    </Suspense>
  );
}
