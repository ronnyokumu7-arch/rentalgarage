// src/hooks/useIsPhone.ts
// Screen-size checks, so a page builds only the layout it will show instead of
// building both and hiding one with CSS (half the work on a phone).
//
// The answer is known on the very first render in the browser. It is null
// only where there is no window (the server); signed-in screens never render
// there (the dashboard shows its loading spinner on the server), so pages
// can use it straight away. While it is null, render both layouts and let
// the md:/lg: classes decide, as before.
"use client";

import { useEffect, useState } from "react";

/** Below the md breakpoint (768px): where list pages switch to their phone layout. */
export const PHONE_QUERY = "(max-width: 767.98px)";
/** Below the lg breakpoint (1024px): the Dashboard's phone/tablet layout. */
export const BELOW_LG_QUERY = "(max-width: 1023.98px)";

export function useMediaQuery(query: string): boolean | null {
  const [matches, setMatches] = useState<boolean | null>(() =>
    typeof window === "undefined" ? null : window.matchMedia(query).matches
  );

  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);

  return matches;
}

/** True below md (768px). null only on the server. */
export function useIsPhone(): boolean | null {
  return useMediaQuery(PHONE_QUERY);
}
