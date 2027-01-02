// src/hooks/useShowFirstError.ts
// Long forms: when a save is refused, brings the first wrong box (or the message on top) into view.
"use client";

import { useEffect, useRef } from "react";

/** Put the returned ref on an element inside the form. `attempt` is anything that changes with each refusal. */
export function useShowFirstError<T extends HTMLElement>(attempt: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!attempt) return;
    const form = ref.current?.closest("form");
    const box = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (box ?? form?.querySelector<HTMLElement>('[role="alert"]'))?.scrollIntoView({ block: "center" });
    box?.focus({ preventScroll: true });
  }, [attempt]);
  return ref;
}
