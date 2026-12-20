// src/components/forms/FieldShell.tsx
// Label + control + hint/error, shared by TextField, SelectField and TextAreaField.
// Brand tokens only, so these are the token-correct fields to build new forms with.
import type { ReactNode } from "react";

export interface FieldShellProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}

export const fieldMessageId = (id: string) => `${id}-message`;

/** Classes for the control itself (input, select, textarea). */
export function fieldControlClass({ error, leadingIcon }: { error?: string; leadingIcon?: boolean }): string {
  return [
    "w-full rounded-lg border bg-surface text-sm text-ink-primary placeholder-ink-faint outline-none transition-all",
    "py-2.5 pr-3 focus:ring-2 disabled:bg-surface-sunken disabled:text-ink-muted disabled:cursor-not-allowed",
    leadingIcon ? "pl-10" : "pl-3",
    error
      ? "border-danger focus:ring-danger/20 focus:border-danger"
      : "border-surface-border focus:ring-primary/30 focus:border-primary",
  ].join(" ");
}

export default function FieldShell({ id, label, required, error, hint, children }: FieldShellProps) {
  const messageId = fieldMessageId(id);
  return (
    <div>
      <label htmlFor={id} className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
        {label}
        {required && (
          <span className="text-danger ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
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
}
