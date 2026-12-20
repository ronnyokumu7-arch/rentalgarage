// src/hooks/partner/useNewPasswordFields.ts
// "New password + confirm" state shared by invite setup, reset and change.
"use client";

import { useState } from "react";
import { isStrongPassword } from "@/lib/password-rules";

export function useNewPasswordFields() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const mismatch = confirm.length > 0 && confirm !== password;
  const isValid = isStrongPassword(password) && confirm === password;

  const reset = () => {
    setPassword("");
    setConfirm("");
  };

  return { password, setPassword, confirm, setConfirm, mismatch, isValid, reset };
}
