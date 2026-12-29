// src/hooks/useIsPhone.ts
// True below the md breakpoint (768px), where pages switch to their phone layout.
// null until the first check in the browser, so nothing flashes the wrong layout.
"use client";

import { useEffect, useState } from "react";

const PHONE_QUERY = "(max-width: 767.98px)";

export function useIsPhone(): boolean | null {
  const [isPhone, setIsPhone] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia(PHONE_QUERY);
    const update = () => setIsPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isPhone;
}
