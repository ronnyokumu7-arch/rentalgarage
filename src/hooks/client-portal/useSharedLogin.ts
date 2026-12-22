// src/hooks/client-portal/useSharedLogin.ts
// Shared login link: phone/ID → emailed code → agency + password.
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientPortalLoginApi, type AgencyChoice } from "@/lib/api/clientPortalLogin";

export type SharedLoginStep = "identifier" | "code" | "agency" | "no-accounts";

const RESEND_WAIT_SECONDS = 30;

export function useSharedLogin() {
  const { loginWithPass } = useClientAuth();
  const submission = useFormSubmission();

  const [step, setStep] = useState<SharedLoginStep>("identifier");
  const [identifier, setIdentifier] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [code, setCode] = useState("");
  const [ticket, setTicket] = useState("");
  const [agencies, setAgencies] = useState<AgencyChoice[]>([]);
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [password, setPassword] = useState("");
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = useCallback(
    () =>
      submission.run(async () => {
        const result = await clientPortalLoginApi.start(identifier.trim());
        setChallengeId(result.challenge_id);
        setSentMessage(result.message);
        setCode("");
        setResendIn(RESEND_WAIT_SECONDS);
        setStep("code");
      }),
    [identifier, submission],
  );

  const submitIdentifier = (event: FormEvent) => {
    event.preventDefault();
    void sendCode();
  };

  const resendCode = () => {
    if (resendIn > 0) return;
    void sendCode();
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(async () => {
      const result = await clientPortalLoginApi.verify(challengeId, code.trim());
      setTicket(result.ticket);
      setAgencies(result.agencies);
      setTenantId(result.agencies.length === 1 ? result.agencies[0].tenant_id : null);
      setPassword("");
      setStep(result.agencies.length ? "agency" : "no-accounts");
    });
  };

  const submitPassword = (event: FormEvent) => {
    event.preventDefault();
    if (tenantId === null) {
      submission.setError("Choose the agency you want to sign in to.");
      return;
    }
    void submission.run(() => loginWithPass(ticket, tenantId, password));
  };

  const startOver = () => {
    submission.clearErrors();
    setStep("identifier");
    setChallengeId("");
    setSentMessage("");
    setCode("");
    setTicket("");
    setAgencies([]);
    setTenantId(null);
    setPassword("");
  };

  return {
    step,
    identifier,
    setIdentifier,
    sentMessage,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, "").slice(0, 6)),
    agencies,
    tenantId,
    setTenantId,
    password,
    setPassword,
    resendIn,
    submitIdentifier,
    resendCode,
    submitCode,
    submitPassword,
    startOver,
    submitting: submission.submitting,
    error: submission.error,
  };
}
