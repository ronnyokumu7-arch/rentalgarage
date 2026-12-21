// src/hooks/partner-contract/useSignForm.ts
// Typed full name, drawn signature and "I agree": all three before signing.
"use client";

import { useRef, useState, type FormEvent } from "react";
import type { SignaturePadRef } from "@/components/public-docs/SignaturePad";
import type { ContractSignInput } from "@/lib/partner-contract/types";

export function useSignForm(defaultName: string, onSign: (input: ContractSignInput) => Promise<unknown>) {
  const pad = useRef<SignaturePadRef>(null);
  const [name, setName] = useState(defaultName);
  const [hasSignature, setHasSignature] = useState(false);
  const [agree, setAgree] = useState(false);

  const nameOk = name.trim().split(/\s+/).join(" ").length >= 3;
  const ready = nameOk && hasSignature && agree;

  const clear = () => {
    pad.current?.clear();
    setHasSignature(false);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const signature = pad.current?.getSignature();
    if (!ready || !signature) return;
    await onSign({ signer_name: name.trim(), signature, agree });
  };

  return { pad, name, setName, nameOk, setHasSignature, hasSignature, agree, setAgree, ready, clear, onSubmit };
}
