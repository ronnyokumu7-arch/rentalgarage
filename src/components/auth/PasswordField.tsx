// src/components/auth/PasswordField.tsx
// Password input with a show/hide toggle.
"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeSlash, Lock } from "@phosphor-icons/react";
import AuthTextField, { type AuthTextFieldProps } from "@/components/auth/AuthTextField";

type PasswordFieldProps = Omit<AuthTextFieldProps, "icon" | "type" | "trailing">;

const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(props, ref) {
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? EyeSlash : Eye;

  return (
    <AuthTextField
      ref={ref}
      icon={Lock}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="p-1.5 rounded-ui text-ink-faint hover:text-ink-primary hover:bg-surface-hover transition-colors"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          <ToggleIcon size={16} weight="bold" />
        </button>
      }
      {...props}
    />
  );
});

export default PasswordField;
