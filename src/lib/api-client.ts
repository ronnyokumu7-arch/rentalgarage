// src/lib/api-client.ts
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { env } from "@/lib/env";
import { showAppToast } from "@/lib/app-toast";
import type { AppToastResponse } from "@/lib/app-toast";
import { normalizeApiErrorBody } from "@/lib/api-error";

// ─── REFRESH HANDLER REGISTRY (staff dashboard only) ────────────────────────
type RefreshHandler = () => Promise<string | null>;
let refreshHandler: RefreshHandler | null = null;

export function registerRefreshHandler(handler: RefreshHandler | null) {
  refreshHandler = handler;
}

/** Gets a fresh staff access token (shared with the request interceptor). Null when the session is over. */
export async function refreshStaffSession(): Promise<string | null> {
  return refreshHandler ? refreshHandler() : null;
}

// ─── TOAST BRIDGE ────────────────────────────────────────────────────────────
declare module "axios" {
  export interface AxiosRequestConfig {
    skipToast?: boolean;
    /** Keep the success toast but not the error one: for forms that show the server's error themselves. */
    skipErrorToast?: boolean;
  }
}

/** True when the api-client already showed this error's message as a toast,
 *  so a form's own catch shouldn't toast it again. */
export function errorToastShown(error: unknown): boolean {
  return Boolean((error as { toastShown?: boolean } | null)?.toastShown);
}

function isStandardResponse(data: unknown): data is AppToastResponse {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return typeof d.type === "string" && typeof d.title === "string" && typeof d.message === "string";
}

function showBackendResponse(response: AppToastResponse) {
  showAppToast(response);
}

// ─── COOKIE HELPERS ──────────────────────────────────────────────────────────
const getCookie = (name: string): string | null => {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
};

const clearCookie = (name: string) => {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
};

// ─── CONTEXT DETECTION ───────────────────────────────────────────────────────
// Client portal lives under /client/*. (/portal/* is the public quotation portal.)
const CLIENT_TOKEN_KEY = "rm_client_token";
const STAFF_TOKEN_KEY = "rm_token";

const isClientPortalPath = (pathname: string): boolean => pathname === "/client" || pathname.startsWith("/client/");

// Partner portal pages use their own client (src/lib/partner/api-client.ts).
// This staff client must never redirect a partner to the staff or client login.
const isPartnerPortalPath = (pathname: string): boolean => pathname === "/partner" || pathname.startsWith("/partner/");

// One check at a time: a page firing several requests that all come back 401
// asks the server once.
let clientCheck: Promise<boolean> | null = null;

/** Whether the client's pass still works: true unless the server says it's over (401/403)
 *  or there's no pass. A network failure counts as live, so a blip never signs anyone out.
 *  Uses plain axios, so it never loops back through the interceptor below. */
function clientSessionIsLive(): Promise<boolean> {
  const token = getCookie(CLIENT_TOKEN_KEY);
  if (!token) return Promise.resolve(false);
  clientCheck ??= axios
    .get(`${env.NEXT_PUBLIC_API_URL}/clients/me`, { headers: { Authorization: `Bearer ${token}` }, timeout: 10000 })
    .then(() => true)
    .catch((err: AxiosError) => {
      const status = err.response?.status;
      return status !== 401 && status !== 403;
    })
    .finally(() => {
      clientCheck = null;
    });
  return clientCheck;
}

/** The token a signed-in staff member or client sends, for callers outside axios. */
export function getStoredToken(audience: "staff" | "client"): string | null {
  return getCookie(audience === "client" ? CLIENT_TOKEN_KEY : STAFF_TOKEN_KEY);
}

// Initialize Axios instance
const apiClient = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

const requestStartedAt = new WeakMap<object, number>();

// ─── REQUEST INTERCEPTOR ─────────────────────────────────────────────────────
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const requestId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    config.headers["X-Request-ID"] = requestId;
    requestStartedAt.set(config, performance.now());
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      config.headers.delete("Content-Type");
    }

    if (typeof window !== "undefined") {
      // ✅ Pick the token by context: client portal pages use the client token,
      // everything else uses the staff token. Never mix them.
      const tokenKey = isClientPortalPath(window.location.pathname) ? CLIENT_TOKEN_KEY : STAFF_TOKEN_KEY;
      const token = getCookie(tokenKey);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── RESPONSE INTERCEPTOR ────────────────────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => {
    if (!response.config.skipToast && isStandardResponse(response.data)) {
      showBackendResponse(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const pathname = typeof window !== "undefined" ? window.location.pathname : "";
    const requestId = originalRequest?.headers?.["X-Request-ID"];
    const startedAt = requestStartedAt.get(originalRequest);
    const elapsedMs = startedAt == null ? undefined : Math.round(performance.now() - startedAt);

    const isClientPortal = isClientPortalPath(pathname);

    const isAuthPage =
      pathname.includes("/login") ||
      pathname.includes("/setup") ||
      pathname.includes("/forgot-password") ||
      pathname.includes("/reset-password");

    const isAuthRequest =
      originalRequest?.url?.includes("/auth/refresh") ||
      originalRequest?.url?.includes("/clients/login") ||
      originalRequest?.url?.includes("/clients/password/") ||
      originalRequest?.url?.includes("/clients/setup-portal") ||
      originalRequest?.url?.includes("/clients/me/logout");

    if (
      status === 401 &&
      typeof window !== "undefined" &&
      !isAuthPage &&
      !isAuthRequest &&
      !isPartnerPortalPath(pathname) &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      // ── CLIENT PORTAL: no refresh tokens. One refused request isn't proof the
      // session is over (it may be a page asking for something a client can't
      // have), so ask the server first; only a dead session goes to the login. ──
      if (isClientPortal) {
        if (await clientSessionIsLive()) return Promise.reject(error);
        clearCookie(CLIENT_TOKEN_KEY);
        localStorage.removeItem(CLIENT_TOKEN_KEY);
        setTimeout(() => {
          window.location.href = "/client/login?reason=session_expired";
        }, 100);
        return Promise.reject(error);
      }

      // ── STAFF DASHBOARD: single-flight refresh ─────────────────────────────
      if (!refreshHandler) {
        console.warn("[API Client] Refresh handler is not ready yet.");
        return Promise.reject(error);
      }

      try {
        const newToken = await refreshHandler();

        if (!newToken) {
          console.error("[API Client] Token refresh failed. Logging out.");
          clearCookie(STAFF_TOKEN_KEY);
          localStorage.removeItem(STAFF_TOKEN_KEY);
          localStorage.removeItem("rm_refresh_token");
          setTimeout(() => {
            window.location.href = "/login?reason=session_expired";
          }, 100);
          return Promise.reject(error);
        }

        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        console.error("[API Client] Token refresh threw error:", refreshError);
        return Promise.reject(refreshError);
      }
    }

    const responseData = error.response?.data;
    if (error.response) {
      error.response.data = normalizeApiErrorBody(responseData) as typeof error.response.data;
    }
    if (
      status !== 401 &&
      !originalRequest.skipToast &&
      !originalRequest.skipErrorToast &&
      isStandardResponse(responseData)
    ) {
      showBackendResponse(responseData);
      (error as AxiosError & { toastShown?: boolean }).toastShown = true;
    }

    if (error.code === "ECONNABORTED" && error.message.includes("timeout")) {
      console.error("[API Client] Request timed out.", { requestId, elapsedMs, url: originalRequest.url });
    }

    if (status && status >= 500) {
      console.error(`[API Client] Server Error (${status}):`, { requestId, elapsedMs, url: originalRequest.url });
    }

    return Promise.reject(error);
  }
);

export default apiClient;
