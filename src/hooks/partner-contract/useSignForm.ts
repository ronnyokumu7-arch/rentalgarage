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
  const [problem, setProblem] = useState<string | null>(null);

  const ready = hasSignature && agree;

  const clear = () => {
    pad.current?.clear();
    setHasSignature(false);
    setProblem(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const signature = pad.current?.getSignature();
    if (!signature) {
      // Never fail silently: say what to do.
      setProblem("We couldn't read your signature. Clear it, sign again, then press the button.");
      return;
    }
    setProblem(null);
    await onSign({ signature, agree });
  };

  return { pad, setHasSignature, hasSignature, agree, setAgree, ready, problem, clear, onSubmit };
}
