// src/hooks/client-portal/useSharedLogin.ts
// Shared login page: email + password → emailed code (skipped on a remembered
// device) → agency, when the same email and password open more than one.
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientPortalLoginApi, rememberedDevice, type AgencyChoice } from "@/lib/api/clientPortalLogin";

export type SharedLoginStep = "credentials" | "code" | "agency" | "no-accounts";

const RESEND_WAIT_SECONDS = 30;

export function useSharedLogin() {
  const { loginWithTicket } = useClientAuth();
  const submission = useFormSubmission();

  const [step, setStep] = useState<SharedLoginStep>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [ticket, setTicket] = useState("");
  const [agencies, setAgencies] = useState<AgencyChoice[]>([]);
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  /** With the pass in hand: one agency signs straight in, several ask which. */
  const openAccounts = useCallback(
    async (pass: string, found: AgencyChoice[]) => {
      setPassword("");
      if (found.length === 1) {
        await loginWithTicket(pass, found[0].tenant_id);
        return;
      }
      setTicket(pass);
      setAgencies(found);
      setTenantId(null);
      setStep(found.length ? "agency" : "no-accounts");
    },
    [loginWithTicket],
  );

  const start = useCallback(
    () =>
      submission.run(async () => {
        const result = await clientPortalLoginApi.start(email.trim(), password, rememberedDevice.get());
        if (result.status === "ready" && result.ticket) {
          await openAccounts(result.ticket, result.agencies ?? []);
          return;
        }
        setChallengeId(result.challenge_id ?? "");
        setSentMessage(result.message ?? "We've emailed you a code.");
        setCode("");
        setResendIn(RESEND_WAIT_SECONDS);
        setStep("code");
      }),
    [email, password, submission, openAccounts],
  );

  const submitCredentials = (event: FormEvent) => {
    event.preventDefault();
    void start();
  };

  const resendCode = () => {
    if (resendIn > 0) return;
    void start();
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(async () => {
      const result = await clientPortalLoginApi.verify(challengeId, code.trim(), remember);
      if (result.device_token) rememberedDevice.set(result.device_token);
      await openAccounts(result.ticket, result.agencies);
    });
  };

  const submitAgency = (event: FormEvent) => {
    event.preventDefault();
    if (tenantId === null) {
      submission.setError("Choose the agency you want to sign in to.");
      return;
    }
    void submission.run(() => loginWithTicket(ticket, tenantId));
  };

  const startOver = () => {
    submission.clearErrors();
    setStep("credentials");
    setPassword("");
    setChallengeId("");
    setSentMessage("");
    setCode("");
    setTicket("");
    setAgencies([]);
    setTenantId(null);
  };

  return {
    step,
    email,
    setEmail,
    password,
    setPassword,
    sentMessage,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, "").slice(0, 6)),
    remember,
    setRemember,
    agencies,
    tenantId,
    setTenantId,
    resendIn,
    submitCredentials,
    resendCode,
    submitCode,
    submitAgency,
    startOver,
    submitting: submission.submitting,
    error: submission.error,
  };
}
