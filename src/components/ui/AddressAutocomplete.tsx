// src/components/ui/AddressAutocomplete.tsx
// A labelled location box (pickup, return, destination, home and work address).
// The place search itself lives in LocationInput (Google Places).
"use client";

import { useId } from "react";
import { MapPin } from "@phosphor-icons/react/ssr";
import LocationInput from "@/components/ui/LocationInput";

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

const inputClass =
  "w-full pl-8 pr-9 py-2 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)] outline-none transition-all text-sm";

export default function AddressAutocomplete({
  value,
  onChange,
  placeholder = "Search address...",
  label = "Address",
  className = "",
}: AddressAutocompleteProps) {
  const id = useId();

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-2xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5">
        {label}
      </label>
      <div className="relative">
        <MapPin size={12} className="pointer-events-none absolute left-2.5 top-2.5 z-10 text-[var(--color-ink-subtle)]" aria-hidden="true" />
        <LocationInput id={id} value={value} onChange={onChange} placeholder={placeholder} className={inputClass} />
      </div>
    </div>
  );
}
