// src/lib/partner/session.ts
// Partner token storage. Completely separate from staff (rm_token) and client
// (rm_client_token) storage, so the three sessions can never be mixed up.
//
// - Access token: localStorage + a first-party cookie. The cookie only lets the
//   Next.js middleware gate /partner/* pages before React loads; the backend
//   is the real authority.
// - Refresh token: localStorage, sent in the request body (the API is on a
//   different domain, so its own httpOnly cookie is only a fallback).

export const PARTNER_ACCESS_KEY = "rm_partner_token";
export const PARTNER_REFRESH_KEY = "rm_partner_refresh";
// "Remember me": skips the emailed sign-in code on this device while it's used
// at least once every 7 days. Kept on sign-out on purpose; useless without the password.
export const PARTNER_DEVICE_KEY = "rm_partner_device";

const ACCESS_COOKIE_TTL_MS = 60 * 60 * 1000; // matches the backend access-token lifetime
const CHANNEL_NAME = "rm_partner_session";

const isBrowser = () => typeof window !== "undefined";

export function getPartnerAccessToken(): string | null {
  return isBrowser() ? localStorage.getItem(PARTNER_ACCESS_KEY) : null;
}

export function getPartnerRefreshToken(): string | null {
  return isBrowser() ? localStorage.getItem(PARTNER_REFRESH_KEY) : null;
}

function writeAccessCookie(token: string) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const expires = new Date(Date.now() + ACCESS_COOKIE_TTL_MS).toUTCString();
  document.cookie = `${PARTNER_ACCESS_KEY}=${encodeURIComponent(token)}; expires=${expires}; path=/; SameSite=Lax${secure}`;
}

export function storePartnerTokens(accessToken: string, refreshToken?: string | null) {
  if (!isBrowser()) return;
  localStorage.setItem(PARTNER_ACCESS_KEY, accessToken);
  writeAccessCookie(accessToken);
  if (refreshToken) localStorage.setItem(PARTNER_REFRESH_KEY, refreshToken);
}

export function getPartnerDeviceToken(): string | null {
  return isBrowser() ? localStorage.getItem(PARTNER_DEVICE_KEY) : null;
}

export function storePartnerDeviceToken(token: string | null) {
  if (!isBrowser()) return;
  if (token) localStorage.setItem(PARTNER_DEVICE_KEY, token);
  else localStorage.removeItem(PARTNER_DEVICE_KEY);
}

export function clearPartnerTokens() {
  if (!isBrowser()) return;
  localStorage.removeItem(PARTNER_ACCESS_KEY);
  localStorage.removeItem(PARTNER_REFRESH_KEY);
  document.cookie = `${PARTNER_ACCESS_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

// ─── Cross-tab sync ──────────────────────────────────────────────────────────
// Refresh tokens rotate on every use. When one tab rotates, the others must
// pick up the new pair or their next refresh would be refused.

export type PartnerSessionMessage =
  | { type: "tokens_rotated"; access_token: string; refresh_token: string }
  | { type: "signed_out" };

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (!isBrowser() || typeof BroadcastChannel === "undefined") return null;
  channel ??= new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function broadcastPartnerSession(message: PartnerSessionMessage) {
  getChannel()?.postMessage(message);
}

export function subscribePartnerSession(onMessage: (message: PartnerSessionMessage) => void) {
  const ch = getChannel();
  if (!ch) return () => {};
  const handler = (event: MessageEvent<PartnerSessionMessage>) => onMessage(event.data);
  ch.addEventListener("message", handler);
  return () => ch.removeEventListener("message", handler);
}
