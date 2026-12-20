// src/hooks/partner/usePartnerForgotPassword.ts
"use client";

import { useState, type FormEvent } from "react";
import { partnerAuthApi } from "@/lib/api/partnerAuth";
import { useFormSubmission } from "@/hooks/useFormSubmission";

export function usePartnerForgotPassword() {
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const submission = useFormSubmission();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(async () => {
      // The server replies the same whether or not the account exists.
      const notice = await partnerAuthApi.forgotPassword(email.trim());
      setSentMessage(notice.message);
    });
  };

  return { email, setEmail, sentMessage, onSubmit, ...submission };
}
