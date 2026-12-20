// src/components/forms/TextField.tsx
// Labelled text/number/date input with an optional leading icon.
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import FieldShell, { fieldControlClass, fieldMessageId } from "@/components/forms/FieldShell";

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: Icon;
  error?: string;
  hint?: ReactNode;
}

const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, icon: IconCmp, error, hint, id, required, className = "", ...inputProps },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell id={inputId} label={label} required={required} error={error} hint={hint}>
      <div className="relative">
        {IconCmp && (
          <IconCmp
            size={18}
            weight="bold"
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? fieldMessageId(inputId) : undefined}
          className={`${fieldControlClass({ error, leadingIcon: Boolean(IconCmp) })} ${className}`}
          {...inputProps}
        />
      </div>
    </FieldShell>
  );
});

export default TextField;
