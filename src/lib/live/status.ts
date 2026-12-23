// src/lib/live/status.ts
// Whether this tab is hearing live changes from the server, and a small
// in-page bus that tells hand-written loaders something changed.
"use client";

export type LiveChange = { k: string; id: number | null };

/** Fallback re-check while the live stream is down or the page has none. */
export const LIVE_FALLBACK_MS = 60_000;

const CHANGE_EVENT = "live:change";

let connected = false;
const statusListeners = new Set<(on: boolean) => void>();

export function isLiveConnected(): boolean {
  return connected;
}

export function setLiveConnected(on: boolean) {
  if (connected === on) return;
  connected = on;
  statusListeners.forEach((listener) => listener(on));
}

export function subscribeLiveStatus(listener: (on: boolean) => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

/** `null` kinds means "re-read everything" (after a reconnect or a missed burst). */
export function emitLiveChange(kinds: string[] | null) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string[] | null>(CHANGE_EVENT, { detail: kinds }));
}

export function subscribeLiveChange(listener: (kinds: string[] | null) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = (event: Event) => listener((event as CustomEvent<string[] | null>).detail ?? null);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}
