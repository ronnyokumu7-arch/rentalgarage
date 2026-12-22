// src/hooks/partner/usePartnerConfirmEmail.ts
// The confirm-email page: reads the token from the link, confirms on click.
"use client";

import { useEffect, useRef, useState } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { partnerAuthApi } from "@/lib/api/partnerAuth";

export function usePartnerConfirmEmail() {
  const { isAuthenticated, retry } = usePartnerAuth();
  const submission = useFormSubmission();
  const [token, setToken] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState<string | null>(null);
  const readOnce = useRef<string | null>(null);

  // The token is in the #fragment so it never reaches a server log; read it once, then hide it.
  // The ref keeps it if the effect runs again (React does that in development).
  useEffect(() => {
    if (readOnce.current === null) {
      readOnce.current = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
      if (readOnce.current) window.history.replaceState(null, "", window.location.pathname);
    }
    setToken(readOnce.current);
  }, []);

  const confirm = async () => {
    if (!token) return;
    let email = "";
    const ok = await submission.run(async () => {
      email = (await partnerAuthApi.confirmEmail(token)).email;
    });
    if (ok) {
      setNewEmail(email);
      if (isAuthenticated) void retry(); // refresh the signed-in profile
    }
  };

  return {
    loading: token === null,
    linkIsComplete: Boolean(token),
    newEmail,
    isAuthenticated,
    error: submission.error,
    submitting: submission.submitting,
    confirm,
  };
}
