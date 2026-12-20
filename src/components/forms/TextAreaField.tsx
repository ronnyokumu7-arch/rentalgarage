// src/components/forms/TextAreaField.tsx
// Labelled multi-line input.
import { forwardRef, useId, type ReactNode, type TextareaHTMLAttributes } from "react";
import FieldShell, { fieldControlClass, fieldMessageId } from "@/components/forms/FieldShell";

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, error, hint, id, required, rows = 3, className = "", ...areaProps },
  ref,
) {
  const autoId = useId();
  const areaId = id ?? autoId;
  return (
    <FieldShell id={areaId} label={label} required={required} error={error} hint={hint}>
      <textarea
        ref={ref}
        id={areaId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? fieldMessageId(areaId) : undefined}
        className={`${fieldControlClass({ error })} resize-none ${className}`}
        {...areaProps}
      />
    </FieldShell>
  );
});

export default TextAreaField;
