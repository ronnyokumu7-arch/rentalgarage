// src/lib/partner/api-client.ts
// The partner portal's own HTTP client. It only ever sends the partner token,
// only refreshes through /partner/auth/refresh, and only ever redirects to the
// partner login, so a partner request can never touch the staff session.
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { env } from "@/lib/env";
import { showAppToast, type AppToastResponse } from "@/lib/app-toast";
import { normalizeApiErrorBody } from "@/lib/api-error";
import {
  broadcastPartnerSession,
  clearPartnerTokens,
  getPartnerAccessToken,
  getPartnerRefreshToken,
  storePartnerTokens,
} from "@/lib/partner/session";
import type { PartnerTokens } from "@/lib/partner/types";
import { PARTNER_LOGIN_PATH } from "@/lib/partner/routes";

// Requests that must never trigger a refresh-and-retry.
const AUTH_ENDPOINTS = [
  "/partner/auth/login",
  "/partner/auth/verify-code",
  "/partner/auth/refresh",
  "/partner/auth/logout",
  "/partner/auth/setup",
  "/partner/auth/forgot-password",
  "/partner/auth/reset-password",
];

const partnerApi = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

function isStandardResponse(data: unknown): data is AppToastResponse {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return typeof d.type === "string" && typeof d.title === "string" && typeof d.message === "string";
}

// ─── Single-flight refresh ───────────────────────────────────────────────────
// Many requests can fail with 401 at once; only one refresh runs, the rest wait.
// Resolves with new tokens, or null when the session is definitely over.
// Rejects on network/server trouble, which must NOT sign the partner out.
let inFlight: Promise<PartnerTokens | null> | null = null;

async function rotate(): Promise<PartnerTokens | null> {
  const refresh_token = getPartnerRefreshToken();
  try {
    // Plain axios: this call must not pass through our own 401 handling.
    const res = await axios.post<PartnerTokens>(
      `${env.NEXT_PUBLIC_API_URL}/partner/auth/refresh`,
      refresh_token ? { refresh_token } : {},
      { withCredentials: true, timeout: 15000 },
    );
    const tokens = res.data;
    storePartnerTokens(tokens.access_token, tokens.refresh_token);
    broadcastPartnerSession({
      type: "tokens_rotated",
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    });
    return tokens;
  } catch (error) {
    const status = (error as AxiosError).response?.status;
    if (status === 401 || status === 403) return null;
    throw error;
  }
}

export function refreshPartnerSession(): Promise<PartnerTokens | null> {
  inFlight ??= rotate().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

export function endPartnerSession(reason?: "session_expired") {
  clearPartnerTokens();
  broadcastPartnerSession({ type: "signed_out" });
  if (typeof window !== "undefined" && !window.location.pathname.startsWith(PARTNER_LOGIN_PATH)) {
    const next = reason ? `${PARTNER_LOGIN_PATH}?reason=${reason}` : PARTNER_LOGIN_PATH;
    window.location.assign(next);
  }
}

// ─── Interceptors ────────────────────────────────────────────────────────────
partnerApi.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getPartnerAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    config.headers["X-Request-ID"] = crypto.randomUUID();
  }
  return config;
});

partnerApi.interceptors.response.use(
  (response) => {
    if (!response.config.skipToast && isStandardResponse(response.data)) {
      showAppToast(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;
    const isAuthEndpoint = AUTH_ENDPOINTS.some((path) => original?.url?.includes(path));

    if (status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      let tokens: PartnerTokens | null;
      try {
        tokens = await refreshPartnerSession();
      } catch {
        // Couldn't reach the server: keep the session, surface the failure.
        return Promise.reject(error);
      }
      if (!tokens) {
        endPartnerSession("session_expired");
        return Promise.reject(error);
      }
      original.headers.Authorization = `Bearer ${tokens.access_token}`;
      return partnerApi(original);
    }

    const body = error.response?.data;
    if (error.response) {
      error.response.data = normalizeApiErrorBody(body) as typeof error.response.data;
    }
    if (status !== 401 && !original?.skipToast && isStandardResponse(body)) {
      showAppToast(body);
    }
    return Promise.reject(error);
  },
);

export default partnerApi;
