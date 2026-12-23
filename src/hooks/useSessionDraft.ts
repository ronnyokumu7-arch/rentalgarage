"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredDraft<T> {
  savedAt: number;
  value: T;
}

/**
 * Keeps an in-progress form in this browser tab for up to one day.
 * Callers must scope `key` to the signed-in user and tenant. Files are not
 * serializable and must be selected again after a page reload.
 */
export function useSessionDraft<T>(key: string | null, value: T, restore: (value: T) => void, ttlMs = DEFAULT_TTL_MS) {
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;

  useEffect(() => {
    setLoadedKey(null);
    setStorageAvailable(false);
    if (!key) return;

    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const stored = JSON.parse(raw) as StoredDraft<T>;
        if (Date.now() - stored.savedAt <= ttlMs) restoreRef.current(stored.value);
        else sessionStorage.removeItem(key);
      }
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* storage may be disabled */
      }
    }
    setLoadedKey(key);
  }, [key, ttlMs]);

  useEffect(() => {
    if (!key || loadedKey !== key) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), value }));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [key, loadedKey, value]);

  const saveNow = useCallback(
    (nextValue: T) => {
      if (!key) return;
      try {
        sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), value: nextValue }));
        setStorageAvailable(true);
      } catch {
        setStorageAvailable(false);
      }
    },
    [key]
  );

  const clear = useCallback(() => {
    if (!key) return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* storage may be disabled */
    }
  }, [key]);

  return { ready: !!key && loadedKey === key, storageAvailable, clear, saveNow };
}
