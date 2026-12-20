// src/hooks/partner/usePartnerLoginForm.ts
"use client";

import { useState, type FormEvent } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";

export function usePartnerLoginForm(redirectTo?: string | null) {
  const { login } = usePartnerAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submission = useFormSubmission();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(() => login({ email: email.trim(), password }, redirectTo ?? undefined));
  };

  return { email, setEmail, password, setPassword, onSubmit, ...submission };
}
