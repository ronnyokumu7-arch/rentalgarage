// src/hooks/client-portal/useEmailChange.ts
// Add or change the portal email: send a code to the new address, then confirm it.
"use client";

import { useState, type FormEvent } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientEmailApi } from "@/lib/api/clientPortalLogin";

export type EmailChangeStep = "email" | "code" | "done";

export function useEmailChange() {
  const { updateClient } = useClientAuth();
  const submission = useFormSubmission();
  const [step, setStep] = useState<EmailChangeStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const sendCode = (event?: FormEvent) => {
    event?.preventDefault();
    void submission.run(async () => {
      const result = await clientEmailApi.sendCode(email.trim());
      setSentMessage(result.message);
      setCode("");
      setStep("code");
    });
  };

  const confirm = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(async () => {
      const updated = await clientEmailApi.confirm(code.trim());
      updateClient(updated);
      setStep("done");
    });
  };

  const reset = () => {
    submission.clearErrors();
    setStep("email");
    setEmail("");
    setCode("");
    setSentMessage("");
  };

  return {
    step,
    email,
    setEmail,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, "").slice(0, 6)),
    sentMessage,
    sendCode,
    confirm,
    backToEmail: () => {
      submission.clearErrors();
      setStep("email");
    },
    reset,
    submitting: submission.submitting,
    error: submission.error,
  };
}
