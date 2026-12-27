// src/components/ui/LocationInput.tsx
// A text box for places and addresses that suggests real places as you type
// (Google Places, or OpenStreetMap until the Google key is set; see
// lib/google-places). Saves plain text, exactly like a normal text box: picking a
// suggestion fills in its full name, and anything typed by hand is kept as typed.
// If the search can't be reached it is simply a text box.
"use client";

import { useEffect, useId, useRef, useState, type InputHTMLAttributes } from "react";
import { MapPin } from "@phosphor-icons/react/ssr";
import {
  newPlaceSession,
  placeSearchAvailable,
  placeSource,
  searchPlaces,
  type PlaceSuggestion,
} from "@/lib/google-places";

const MIN_LETTERS = 3;
const PAUSE_MS = 300;

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onChange: (value: string) => void;
};

export default function LocationInput({ value, onChange, onFocus, onKeyDown, ...inputProps }: Props) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const session = useRef<object | null>(null);
  const latest = useRef(0);
  const listId = useId();

  useEffect(() => {
    const close = (event: MouseEvent | TouchEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      clearTimeout(timer.current);
    };
  }, []);

  const search = (query: string) => {
    clearTimeout(timer.current);
    if (!placeSearchAvailable || query.trim().length < MIN_LETTERS) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      const ticket = ++latest.current;
      setLoading(true);
      try {
        session.current ??= await newPlaceSession();
        const found = await searchPlaces(query.trim(), session.current);
        if (ticket !== latest.current) return; // a newer search is on its way
        setSuggestions(found);
        setActive(-1);
        setOpen(found.length > 0);
      } catch {
        if (ticket === latest.current) setSuggestions([]);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    }, PAUSE_MS);
  };

  const pick = (place: PlaceSuggestion) => {
    clearTimeout(timer.current);
    latest.current++;
    onChange(place.full);
    setSuggestions([]);
    setOpen(false);
    setLoading(false);
    session.current = null; // the next search starts a new session
  };

  const showList = open && suggestions.length > 0;

  return (
    <div ref={wrapperRef} className="relative">
      <input
        {...inputProps}
        type="text"
        value={value}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          onChange(event.target.value);
          search(event.target.value);
        }}
        onFocus={(event) => {
          if (suggestions.length > 0) setOpen(true);
          onFocus?.(event);
        }}
        onKeyDown={(event) => {
          if (showList && event.key === "ArrowDown") {
            event.preventDefault();
            setActive((i) => (i + 1) % suggestions.length);
          } else if (showList && event.key === "ArrowUp") {
            event.preventDefault();
            setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
          } else if (showList && event.key === "Enter" && active >= 0) {
            event.preventDefault(); // pick the place, don't send the form
            pick(suggestions[active]);
          } else if (showList && event.key === "Escape") {
            event.preventDefault();
            setOpen(false);
          }
          onKeyDown?.(event);
        }}
      />
      {loading && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent"
        />
      )}

      {showList && (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] shadow-xl">
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto">
            {suggestions.map((place, i) => (
              <li
                key={place.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // mousedown, not click: picks before the box loses focus
                onMouseDown={(event) => {
                  event.preventDefault();
                  pick(place);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-start gap-2.5 border-b border-[var(--color-surface-border)] px-3 py-2.5 last:border-0 ${
                  i === active ? "bg-[var(--color-surface-hover)]" : ""
                }`}
              >
                <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--color-ink-subtle)]" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-[var(--color-ink)]">{place.main}</span>
                  {place.secondary && (
                    <span className="block truncate text-xs text-[var(--color-ink-muted)]">{place.secondary}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {/* Credit the source: Google requires its mark when its suggestions show without a map;
              OpenStreetMap's licence requires a credit line. */}
          <div className="flex justify-end border-t border-[var(--color-surface-border)] px-3 py-1.5">
            {placeSource === "openstreetmap" ? (
              <span className="text-2xs text-[var(--color-ink-subtle)]">© OpenStreetMap contributors</span>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png"
                  alt="Powered by Google"
                  width={144}
                  height={18}
                  className="h-[18px] w-auto dark:hidden"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-non-white3.png"
                  alt="Powered by Google"
                  width={144}
                  height={18}
                  className="hidden h-[18px] w-auto dark:block"
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
