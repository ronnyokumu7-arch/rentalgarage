// src/components/partner/layout/PartnerContentGate.tsx
// Shows a spinner while the session loads, a retry screen on temporary
// failures, and the page only once the partner is known.
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { WarningCircle } from "@phosphor-icons/react";
import Spinner from "@/components/ui/Spinner";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { PARTNER_LOGIN_PATH } from "@/lib/partner/routes";

export default function PartnerContentGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, loadError, retry } = usePartnerAuth();
  const router = useRouter();
  const signedOut = !isLoading && !loadError && !isAuthenticated;

  useEffect(() => {
    if (signedOut) router.replace(PARTNER_LOGIN_PATH);
  }, [signedOut, router]);

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <div className="w-16 h-16 rounded-ui bg-danger-bg flex items-center justify-center mb-4">
          <WarningCircle size={32} className="text-danger" weight="fill" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold text-ink-primary font-display mb-2">Couldn&apos;t load your account</h2>
        <p className="text-sm text-ink-muted mb-6 max-w-md">
          This is usually a temporary connection problem. You&apos;re still signed in.
        </p>
        <button
          type="button"
          onClick={() => void retry()}
          className="btn-primary px-4 py-2 rounded-ui text-sm font-semibold"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (isLoading || signedOut) {
    return <Spinner size="xl" color="muted" centered />;
  }

  return <>{children}</>;
}
