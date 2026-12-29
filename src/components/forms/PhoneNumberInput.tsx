// src/components/forms/PhoneNumberInput.tsx
// The one phone box: [flag +254 ▾][ 712 345 678 ]. Kenya first; any country can
// be picked (search by name or code), or found by pasting a number with its +code.
// Hands back the standard form (+254712345678), or "" when empty, however the
// number was typed: 0791 123 456, 791123456, 254791123456, +254 (0) 791 123 456.
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CaretDown, Check, MagnifyingGlass } from "@phosphor-icons/react";
import AnchoredDropdown from "@/components/ui/AnchoredDropdown";
import { COUNTRY_ALIASES } from "@/lib/phone/countries";
import {
  HOME_COUNTRY,
  MAIN_COUNTRY_FOR_CODE,
  MAX_PHONE_DIGITS,
  PHONE_COUNTRIES,
  PINNED_COUNTRIES,
  flagUrl,
  formatNational,
  phoneCountry,
  splitPhone,
  toStandardPhone,
  type PhoneCountry,
} from "@/lib/phone";
import { examplePhone } from "@/lib/phone/example";

export interface PhoneNumberInputProps {
  value: string | null | undefined;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Red border. A string is accepted so a form's error message can be passed straight in. */
  error?: boolean | string;
  /** Kenyan numbers only (M-Pesa, Airtel Money): no country picker. */
  kenyaOnly?: boolean;
  /** Smaller, for rows of small inputs (text-xs). */
  compact?: boolean;
  placeholder?: string;
  onBlur?: () => void;
  className?: string;
  "aria-describedby"?: string;
  "aria-label"?: string;
}

const pinned = PINNED_COUNTRIES.map((code) => phoneCountry(code)).filter(Boolean) as PhoneCountry[];

/**
 * How well a country fits the search, best first; null when it does not fit.
 * "uk" → United Kingdom (its alias) before Ukraine; "uga" → Uganda before
 * Portugal; "44" → United Kingdom before Guernsey, then +441….
 */
function searchRank(country: PhoneCountry, query: string): number | null {
  const q = query.trim().toLowerCase().replace(/^\+/, "");
  if (!q) return 0;
  if (/^\d+$/.test(q)) {
    if (country.dial !== q) return country.dial.startsWith(q) ? 2 : null;
    return (MAIN_COUNTRY_FOR_CODE[q] ?? country.code) === country.code ? 0 : 1;
  }
  const name = country.name.toLowerCase();
  const aliases = (COUNTRY_ALIASES[country.code] ?? "").split(" ");
  if (country.code.toLowerCase() === q || name === q || aliases.includes(q)) return 0;
  if (name.startsWith(q)) return 1;
  if ([...name.split(/[\s,()-]+/), ...aliases].some((w) => w.startsWith(q))) return 2;
  return name.includes(q) ? 3 : null;
}

/** How many digits come before position `pos` in `text`. */
const digitsBefore = (text: string, pos: number) => text.slice(0, pos).replace(/\D/g, "").length;

/** The position in `text` just after its `count`-th digit. */
function positionAfterDigits(text: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i]) && ++seen === count) return i + 1;
  }
  return text.length;
}

export default function PhoneNumberInput({
  value,
  onChange,
  id,
  name,
  required,
  disabled,
  autoFocus,
  error,
  kenyaOnly = false,
  compact = false,
  placeholder,
  onBlur,
  className = "",
  "aria-describedby": describedBy,
  "aria-label": ariaLabel,
}: PhoneNumberInputProps) {
  const start = splitPhone(value, HOME_COUNTRY);
  const [country, setCountry] = useState(kenyaOnly ? HOME_COUNTRY : start.country);
  const [text, setText] = useState(() => formatNational(start.national, start.country));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastSent = useRef<string>(value ?? "");
  const caretDigits = useRef<number | null>(null);

  // A new value from outside (form loaded, reset): show it.
  useEffect(() => {
    const next = value ?? "";
    if (next === lastSent.current) return;
    lastSent.current = next;
    const split = splitPhone(next, country);
    setCountry(kenyaOnly ? HOME_COUNTRY : split.country);
    setText(formatNational(split.national, split.country));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the value itself changes
  }, [value]);

  // Keep the caret beside the same digit after spaces move around.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (caretDigits.current === null || !el || document.activeElement !== el) return;
    const pos = positionAfterDigits(text, caretDigits.current);
    el.setSelectionRange(pos, pos);
    caretDigits.current = null;
  }, [text]);

  const send = (next: string) => {
    lastSent.current = next;
    onChange(next);
  };

  const handleType = (raw: string, caret: number | null) => {
    caretDigits.current = caret === null ? null : digitsBefore(raw, caret);
    const trimmed = raw.trim();
    // A whole number pasted or typed with its code: find its country.
    if (!kenyaOnly && (trimmed.startsWith("+") || trimmed.startsWith("00"))) {
      const standard = toStandardPhone(trimmed, country);
      const split = splitPhone(standard, country);
      caretDigits.current = null;
      setCountry(split.country);
      setText(formatNational(split.national, split.country));
      send(standard);
      return;
    }
    let digits = raw.replace(/\D/g, "").slice(0, MAX_PHONE_DIGITS);
    const standard = toStandardPhone(digits, country);
    // "254712345678": the code was typed into the box too; keep only what follows it.
    const split = splitPhone(standard, country);
    if (standard && split.country === country && digits.length > split.national.length + 1) {
      if (caretDigits.current !== null) {
        caretDigits.current = Math.max(0, caretDigits.current - (digits.length - split.national.length));
      }
      digits = split.national;
    }
    setText(formatNational(digits, country));
    send(standard);
  };

  const handleBlur = () => {
    // Tidy up: 0791 123 456 → 791 123 456 (the 0 is the +254).
    if (value) {
      const split = splitPhone(value, country);
      if (split.country === country) setText(formatNational(split.national, country));
    }
    onBlur?.();
  };

  const choose = (code: string) => {
    setCountry(code);
    setOpen(false);
    setQuery("");
    const digits = text.replace(/\D/g, "");
    setText(formatNational(digits, code));
    send(digits ? toStandardPhone(digits, code) : "");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const results = useMemo(() => {
    if (!query.trim()) return [...pinned, ...PHONE_COUNTRIES.filter((c) => !PINNED_COUNTRIES.includes(c.code))];
    // Stable sort: within the same rank the list stays in name order.
    return PHONE_COUNTRIES.map((c) => ({ c, rank: searchRank(c, query) }))
      .filter((r): r is { c: PhoneCountry; rank: number } => r.rank !== null)
      .sort((a, b) => a.rank - b.rank)
      .map((r) => r.c);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setActive(
      Math.max(
        0,
        results.findIndex((c) => c.code === country)
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on opening only
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) choose(results[active].code);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      inputRef.current?.focus();
    }
  };

  const current = phoneCountry(country) ?? PHONE_COUNTRIES.find((c) => c.code === HOME_COUNTRY) ?? PHONE_COUNTRIES[0];
  const hasError = Boolean(error);
  const prefix = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG */}
      <img
        src={flagUrl(current.code)}
        alt=""
        width={21}
        height={14}
        className="h-[14px] w-[21px] shrink-0 object-cover ring-1 ring-black/10"
      />
      <span className={`${compact ? "text-xs" : "text-sm"} font-medium text-ink-secondary`}>+{current.dial}</span>
    </>
  );

  return (
    <div
      ref={boxRef}
      className={[
        "flex w-full items-stretch rounded-ui border bg-surface transition-all focus-within:ring-2",
        hasError
          ? "border-danger focus-within:border-danger focus-within:ring-danger/20"
          : "border-surface-border focus-within:border-primary focus-within:ring-primary/30",
        disabled ? "bg-surface-sunken cursor-not-allowed" : "",
        className,
      ].join(" ")}
    >
      {kenyaOnly ? (
        <span className="flex shrink-0 items-center gap-2 border-r border-surface-border pl-3 pr-2.5">{prefix}</span>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-label={`Country code: ${current.name} +${current.dial}. Change country`}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex shrink-0 items-center gap-2 rounded-l-ui border-r border-surface-border pl-3 pr-2 outline-none transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover disabled:cursor-not-allowed disabled:hover:bg-transparent"
        >
          {prefix}
          <CaretDown size={12} weight="bold" aria-hidden="true" className="text-ink-faint" />
        </button>
      )}
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        required={required}
        disabled={disabled}
        autoFocus={autoFocus}
        value={text}
        placeholder={placeholder ?? examplePhone(current.code)}
        onChange={(e) => handleType(e.target.value, e.target.selectionStart)}
        onBlur={handleBlur}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        className={`min-w-0 flex-1 rounded-r-ui bg-transparent pl-3 pr-3 text-ink-primary placeholder-ink-faint outline-none disabled:cursor-not-allowed disabled:text-ink-muted ${
          compact ? "py-2 text-xs" : "py-2.5 text-sm"
        }`}
      />

      <AnchoredDropdown open={open} anchorRef={boxRef} onClose={() => setOpen(false)}>
        <div className="sticky top-0 z-10 border-b border-surface-border bg-surface p-2">
          <div className="relative">
            <MagnifyingGlass
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              ref={searchRef}
              type="search"
              // eslint-disable-next-line jsx-a11y/no-autofocus -- the list was just opened to search it
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKey}
              placeholder="Search country or code"
              aria-label="Search country or code"
              className="w-full rounded-ui border border-surface-border bg-bg py-2 pl-8 pr-2 text-sm text-ink-primary placeholder-ink-faint outline-none focus:border-primary"
            />
          </div>
        </div>
        <div ref={listRef} role="listbox" aria-label="Countries" className="py-1">
          {results.length === 0 && <p className="px-3 py-4 text-center text-sm text-ink-muted">No country found</p>}
          {results.map((c, i) => {
            const selected = c.code === country;
            const endOfPinned = !query.trim() && i === pinned.length - 1;
            return (
              <button
                key={c.code}
                type="button"
                role="option"
                aria-selected={selected}
                data-index={i}
                onClick={() => choose(c.code)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors ${
                  i === active ? "bg-surface-hover" : ""
                } ${endOfPinned ? "mb-1 border-b border-surface-border pb-2.5" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG */}
                <img
                  src={flagUrl(c.code)}
                  alt=""
                  width={21}
                  height={14}
                  loading="lazy"
                  className="h-[14px] w-[21px] shrink-0 object-cover ring-1 ring-black/10"
                />
                <span
                  className={`min-w-0 flex-1 truncate ${selected ? "font-semibold text-ink" : "text-ink-secondary"}`}
                >
                  {c.name}
                </span>
                <span className="shrink-0 text-ink-muted">+{c.dial}</span>
                <Check
                  size={14}
                  weight="bold"
                  aria-hidden="true"
                  className={`shrink-0 text-primary ${selected ? "" : "invisible"}`}
                />
              </button>
            );
          })}
        </div>
      </AnchoredDropdown>
    </div>
  );
}
