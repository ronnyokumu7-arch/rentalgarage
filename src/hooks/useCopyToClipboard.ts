// src/hooks/useCopyToClipboard.ts
// Copies text and shows "copied" for a moment. Shared: prefer this over
// calling navigator.clipboard directly in feature hooks.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/utils/clipboard";

export function useCopyToClipboard(resetAfterMs = 2000) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      try {
        await copyText(text);
      } catch {
        return false;
      }
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), resetAfterMs);
      return true;
    },
    [resetAfterMs]
  );

  return { copied, copy };
}
