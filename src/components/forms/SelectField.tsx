// src/components/forms/SelectField.tsx
// Labelled native select (keyboard- and screen-reader-friendly on every device).
import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { CaretDown, type Icon } from "@phosphor-icons/react";
import FieldShell, { fieldControlClass, fieldMessageId } from "@/components/forms/FieldShell";

export interface SelectFieldOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label: string;
  options: SelectFieldOption[];
  placeholder?: string;
  error?: string;
  hint?: ReactNode;
  /** Optional leading icon, to sit alongside icon text fields. */
  icon?: Icon;
}

const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, options, placeholder, error, hint, icon: IconCmp, id, required, className = "", ...selectProps },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <FieldShell id={selectId} label={label} required={required} error={error} hint={hint}>
      <div className="relative">
        {IconCmp && (
          <IconCmp
            size={18}
            weight="bold"
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
        )}
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? fieldMessageId(selectId) : undefined}
          className={`${fieldControlClass({ error, leadingIcon: Boolean(IconCmp) })} appearance-none cursor-pointer pr-10 ${className}`}
          {...selectProps}
        >
          {placeholder !== undefined && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <CaretDown
          size={16}
          aria-hidden="true"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
        />
      </div>
    </FieldShell>
  );
});

export default SelectField;
