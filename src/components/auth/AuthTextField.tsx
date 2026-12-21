// src/components/auth/AuthTextField.tsx
// Labelled input with a leading icon, in the portal design language.
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";

export interface AuthTextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: Icon;
  error?: string;
  /** Rendered inside the input on the right (e.g. a show-password toggle). */
  trailing?: ReactNode;
  hint?: ReactNode;
}

const AuthTextField = forwardRef<HTMLInputElement, AuthTextFieldProps>(function AuthTextField(
  { label, icon: IconCmp, error, trailing, hint, id, className = "", ...inputProps },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5"
      >
        {label}
      </label>
      <div className="relative">
        <IconCmp
          size={18}
          weight="bold"
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
        />
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`w-full pl-10 ${trailing ? "pr-11" : "pr-3"} py-2.5 rounded-lg border bg-surface text-ink-primary placeholder-ink-faint outline-none transition-all text-sm focus:ring-2 ${
            error
              ? "border-danger focus:ring-danger/20 focus:border-danger"
              : "border-surface-border focus:ring-primary/30 focus:border-primary"
          } ${className}`}
          {...inputProps}
        />
        {trailing && <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {error ? (
        <p id={messageId} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <div id={messageId} className="mt-1.5 text-xs text-ink-subtle">
            {hint}
          </div>
        )
      )}
    </div>
  );
});

export default AuthTextField;
