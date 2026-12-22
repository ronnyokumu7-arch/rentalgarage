// src/components/client-portal/AddEmailBanner.tsx
// Nudges clients without an email to add one (it unlocks the shared login link).
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Envelope, X } from "@phosphor-icons/react";
import { useClientAuth } from "@/context/ClientAuthProvider";

const DISMISS_KEY = "rm_client_add_email_dismissed";

export default function AddEmailBanner() {
  const { client } = useClientAuth();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(true);

  // sessionStorage is read after mount only (server and first client render must match).
  useEffect(() => {
    setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
  }, []);

  if (!client || client.email || dismissed || pathname === "/client/profile") return null;

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="mb-6 flex items-start sm:items-center gap-3 p-4 rounded-2xl border border-info-border bg-info-bg">
      <Envelope size={20} weight="bold" className="text-info shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
      <p className="flex-1 text-sm text-ink-primary">
        <span className="font-semibold">Add your email</span> to sign in from anywhere, without your agency&apos;s link.
      </p>
      <Link href="/client/profile#email" className="btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0">
        Add Email
      </Link>
      <button
        type="button"
        onClick={dismiss}
        className="p-1 rounded-md text-ink-faint hover:text-ink-primary hover:bg-surface-hover shrink-0"
        aria-label="Hide for now"
      >
        <X size={16} weight="bold" />
      </button>
    </div>
  );
}
