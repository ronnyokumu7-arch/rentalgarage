// src/hooks/client-portal/useClientForgotPassword.ts
"use client";

import { useState, type FormEvent } from "react";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientPortalLoginApi } from "@/lib/api/clientPortalLogin";

export function useClientForgotPassword() {
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const submission = useFormSubmission();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(async () => {
      // The server replies the same whether or not the account exists.
      const notice = await clientPortalLoginApi.forgotPassword(email.trim());
      setSentMessage(notice.message);
    });
  };

  return { email, setEmail, sentMessage, onSubmit, ...submission };
}
