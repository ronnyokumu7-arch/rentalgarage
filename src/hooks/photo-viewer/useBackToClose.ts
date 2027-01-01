// src/hooks/photo-viewer/useBackToClose.ts
// While a full-screen view is open, the phone's back button (or swipe-back)
// closes it instead of leaving the page, the way a phone's own photo viewer works.
// It adds one history step on open and removes it again when closed another way.
"use client";

import { useEffect, useRef } from "react";

const KEY = "photoViewer";

export function useBackToClose(onBack: () => void) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const mounted = useRef(false);
  const popped = useRef(false);

  useEffect(() => {
    mounted.current = true;
    // Keep the page's own history data so the app router still recognises the step.
    if (!window.history.state?.[KEY]) {
      window.history.pushState({ ...window.history.state, [KEY]: true }, "");
    }
    const onPop = () => {
      popped.current = true;
      onBackRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      mounted.current = false;
      window.removeEventListener("popstate", onPop);
      // Closed by a tap or swipe: take our history step back out. Deferred so a
      // quick remount (React's development double-run) keeps the step.
      window.setTimeout(() => {
        if (!mounted.current && !popped.current && window.history.state?.[KEY]) window.history.back();
      }, 0);
    };
  }, []);
}
