// src/components/forms/SearchSelectField.tsx
// A labelled picker you can type into: tap it, type a few letters, pick from the list.
// For long lists (car makes and models) where a plain dropdown means endless scrolling.
// Keyboard: ↑ ↓ to move, Enter to pick, Esc to close. Names that START with what was
// typed come first. Options marked `always` (e.g. "Other") stay visible while searching.
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { CaretDown, Check, MagnifyingGlass, type Icon } from "@phosphor-icons/react";
import AnchoredDropdown from "@/components/ui/AnchoredDropdown";
import FieldShell, { fieldControlClass, fieldMessageId } from "@/components/forms/FieldShell";

export interface SearchSelectOption {
  value: string;
  label: string;
  /** Shown before the label (e.g. a brand logo). */
  leading?: ReactNode;
  /** Group heading this option sits under when nothing is typed. */
  group?: string;
  /** Kept in the list while searching, after the matches (e.g. "Other (not listed)"). */
  always?: boolean;
}

interface Props {
  label: string;
  value: string;
  options: SearchSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: Icon;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** What "nothing matches" says, e.g. "No make matches". */
  noMatchText?: string;
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Narrows the list to names that start with the search, or have a word that does
 * ("benz" finds Mercedes-Benz). Only when nothing starts that way does it fall back
 * to names that merely contain it ("bish" still finds Mitsubishi).
 */
function search(options: SearchSelectOption[], query: string): SearchSelectOption[] {
  const q = fold(query.trim());
  const pool = options.filter((o) => !o.always);
  const scored = pool
    .map((o) => {
      const name = fold(o.label);
      const rank = name.startsWith(q)
        ? 0
        : name.split(/[\s-]+/).some((w) => w.startsWith(q))
          ? 1
          : name.includes(q)
            ? 2
            : 3;
      return { o, rank };
    })
    .filter((s) => s.rank < 3)
    .sort((a, b) => a.rank - b.rank || a.o.label.localeCompare(b.o.label));
  const prefixOnly = scored.some((x) => x.rank < 2) ? scored.filter((x) => x.rank < 2) : scored;
  // The same make can sit in "Popular" and "All": list it once when searching.
  const seen = new Set<string>();
  const unique = prefixOnly.map((s) => s.o).filter((o) => !seen.has(o.value) && seen.add(o.value));
  return [...unique, ...options.filter((o) => o.always)];
}

export default function SearchSelectField({
  label,
  value,
  options,
  onChange,
  placeholder = "Choose…",
  icon: IconCmp,
  error,
  hint,
  required,
  disabled,
  autoFocus,
  noMatchText = "Nothing matches",
}: Props) {
  const inputId = useId();
  const listId = `${inputId}-list`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value && !o.group) ?? options.find((o) => o.value === value);
  const searching = query.trim().length > 0;
  const shown = useMemo(() => (searching ? search(options, query) : options), [options, query, searching]);
  const matchCount = shown.filter((o) => !o.always).length;

  // Keep the highlighted row in view while moving with the keyboard.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const openList = () => {
    if (disabled) return;
    setQuery("");
    // Start on the current choice, so Enter keeps it.
    const current = options.findIndex((o) => o.value === value);
    setActive(current >= 0 ? current : 0);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const pick = (option: SearchSelectOption) => {
    onChange(option.value);
    close();
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, shown.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[active]) pick(shown[active]);
    } else if (e.key === "Escape") {
      // Close only this list, not a sheet or dialog it sits in.
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") {
      close();
    }
  };

  let lastGroup: string | undefined;

  return (
    <FieldShell id={inputId} label={label} required={required} error={error} hint={hint}>
      <div ref={wrapRef} className="relative">
        {open ? (
          <MagnifyingGlass
            size={18}
            weight="bold"
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary"
          />
        ) : selected?.leading ? (
          <span className="pointer-events-none absolute left-2.5 top-1/2 flex -translate-y-1/2" aria-hidden="true">
            {selected.leading}
          </span>
        ) : (
          IconCmp && (
            <IconCmp
              size={18}
              weight="bold"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            />
          )
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? fieldMessageId(inputId) : undefined}
          aria-required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          value={open ? query : (selected?.label ?? "")}
          placeholder={open ? `Type to search${selected ? ` · ${selected.label}` : ""}` : placeholder}
          onFocus={openList}
          onClick={() => !open && openList()}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            if (!open) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className={`${fieldControlClass({ error, leadingIcon: Boolean(open || IconCmp || selected?.leading) })} cursor-pointer !pr-9 ${!open && selected?.leading ? "!pl-12" : ""} ${
            open ? "cursor-text border-primary ring-2 ring-primary/30" : ""
          }`}
        />
        <CaretDown
          size={16}
          aria-hidden="true"
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </div>

      <AnchoredDropdown open={open} anchorRef={wrapRef} onClose={close}>
        <ul ref={listRef} id={listId} role="listbox" aria-label={label} className="py-1.5">
          {searching && matchCount === 0 && (
            <li className="px-3 py-2.5 text-sm text-ink-muted" role="presentation">
              {noMatchText} &ldquo;{query.trim()}&rdquo;
            </li>
          )}
          {shown.map((option, index) => {
            const heading = !searching && option.group && option.group !== lastGroup ? option.group : null;
            lastGroup = option.group;
            const isSelected = option.value === value;
            const isActive = index === active;
            return (
              <li key={`${option.group ?? ""}-${option.value}`} role="presentation">
                {heading && (
                  <p className="px-3 pb-1 pt-2.5 text-2xs font-semibold uppercase tracking-wider text-ink-subtle">
                    {heading}
                  </p>
                )}
                {option.always && index > 0 && <div className="mx-3 my-1.5 border-t border-surface-border" />}
                <div
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick(option)}
                  onMouseMove={() => setActive(index)}
                  className={`mx-1.5 flex cursor-pointer items-center gap-3 rounded-ui px-2.5 py-2 text-sm transition-colors ${
                    isActive ? "bg-surface-hover" : ""
                  } ${option.always ? "text-ink-muted" : "text-ink-primary"}`}
                >
                  {option.leading && <span className="flex shrink-0">{option.leading}</span>}
                  <span className={`min-w-0 flex-1 truncate ${isSelected ? "font-semibold" : ""}`}>{option.label}</span>
                  {isSelected && <Check size={16} weight="bold" className="shrink-0 text-primary" aria-hidden="true" />}
                </div>
              </li>
            );
          })}
        </ul>
      </AnchoredDropdown>
    </FieldShell>
  );
}
