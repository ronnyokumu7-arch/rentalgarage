// src/hooks/client-portal/useAgencyLinkLogin.ts
// The agency's own login link: phone or ID number + password for one agency.
"use client";

import { useState, type FormEvent } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";

export function useAgencyLinkLogin(tenantId: number) {
  const { login } = useClientAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const submission = useFormSubmission();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submission.run(() => login(tenantId, identifier.trim(), password));
  };

  return { identifier, setIdentifier, password, setPassword, onSubmit, ...submission };
}
