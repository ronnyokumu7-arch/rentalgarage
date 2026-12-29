"use client";

import { useCallback, useState } from "react";
import { recallPage, rememberPage } from "@/lib/page-memory";

/**
 * A list that a page remembers between visits (see lib/page-memory).
 *
 * - `items`: what the page last showed under this key, or [] the first time.
 * - `setItems`: shows new data and remembers it.
 * - `remembered`: true when there was something to show straight away, so
 *   the page can skip its loading screen and refresh quietly instead.
 *
 * When `key` changes (e.g. Active → Vault), the list switches to what was
 * remembered for the new key.
 */
export function useRememberedList<T>(key: string) {
  const [state, setState] = useState<{ key: string; items: T[] }>(() => ({
    key,
    items: recallPage<T[]>(key) ?? [],
  }));

  let current = state;
  if (state.key !== key) {
    current = { key, items: recallPage<T[]>(key) ?? [] };
    setState(current);
  }

  const setItems = useCallback(
    (items: T[]) => {
      rememberPage(key, items);
      setState({ key, items });
    },
    [key]
  );

  const isRemembered = useCallback(() => recallPage<T[]>(key) !== undefined, [key]);

  return { items: current.items, setItems, isRemembered };
}
