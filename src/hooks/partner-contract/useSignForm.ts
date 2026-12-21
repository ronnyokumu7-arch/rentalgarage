// src/hooks/partner-contract/useSignForm.ts
// Drawn signature and "I agree": both before signing. The name comes from the account, not the form.
"use client";

import { useRef, useState, type FormEvent } from "react";
import type { SignaturePadRef } from "@/components/public-docs/SignaturePad";
import type { ContractSignInput } from "@/lib/partner-contract/types";

export function useSignForm(onSign: (input: ContractSignInput) => Promise<unknown>) {
  const pad = useRef<SignaturePadRef>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [agree, setAgree] = useState(false);

  const ready = hasSignature && agree;

  const clear = () => {
    pad.current?.clear();
    setHasSignature(false);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const signature = pad.current?.getSignature();
    if (!ready || !signature) return;
    await onSign({ signature, agree });
  };

  return { pad, setHasSignature, hasSignature, agree, setAgree, ready, clear, onSubmit };
}
