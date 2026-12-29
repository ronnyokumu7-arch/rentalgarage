"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from "react";
import { useRouter } from "next/navigation";
import apiClient, { registerRefreshHandler } from "@/lib/api-client";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { forgetPageMemory } from "@/lib/page-memory";
import { getQueryClient } from "@/lib/query-client";
import { AuthState, User, Tenant, LoginResponse, LoginCodeChallenge, DeviceLimit } from "@/lib/types";

interface AuthContextType extends AuthState {
  /** Resolves with a challenge when an emailed code is needed, otherwise signs in. */
  login: (email: string, password: string, remember?: boolean) => Promise<LoginCodeChallenge | null>;
  /** Second step: the code from the email. Resolves with the device list at the device limit. */
  verifyCode: (
    challenge: string,
    code: string,
    remember: boolean,
    replaceDeviceId?: number
  ) => Promise<DeviceLimit | null>;
  logout: () => void;
  /** After a password or email change: the server sent fresh tokens for this device. */
  adoptSession: (data: LoginResponse) => void;
  /** After editing your own profile: show the saved details everywhere. */
  updateUser: (user: User) => void;
  refresh: () => Promise<boolean>;
  refreshTenant: () => Promise<void>;
  /**
   * Single-flight refresh queue: multiple 401s queue behind ONE refresh.
   * Returns true if tokens were rotated, false if refresh definitively failed.
   * Callers should ONLY logout when this returns false AND the error was 401
   * (not network).
   */
  refreshQueue: (onSuccess: () => void, onFailure: () => void) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// ✅ PHASE 2: Keep-alive cadence now 30 min (was 10 min for 15-min tokens)
// Matches the backend's 60-min access_token_expire_minutes
const KEEP_ALIVE_INTERVAL_MS = 30 * 60 * 1000;

// ✅ PHASE 2: Cookie TTL must match access token TTL (60 min)
// If cookie expires before token, requests after 60 min are sent without
// Authorization → 401 → refresh (works, but adds unnecessary load)
const ACCESS_TOKEN_COOKIE_TTL_MS = 60 * 60 * 1000;

// ─── CROSS-TAB SYNCHRONIZATION ─────────────────────────────────────────────
const channel =
  typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel("auth_channel") : null;

// ─── TOKEN STORAGE (localStorage + cookie for middleware) ──────────────────
const ACCESS_KEY = "rm_token";
const REFRESH_KEY = "rm_refresh_token";
// "Remember me": skips the emailed sign-in code on this device while it's used
// at least once every 7 days. Kept on sign-out on purpose; useless without the password.
const DEVICE_KEY = "rm_device";

export const getRememberedDevice = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(DEVICE_KEY);
};

const setRememberedDevice = (token: string | null) => {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(DEVICE_KEY, token);
  else localStorage.removeItem(DEVICE_KEY);
};

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
};

const getRefreshToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
};

/**
 * Store access token in BOTH localStorage (for API calls) and a first-party
 * cookie (for Next.js middleware edge validation). The cookie is NOT HttpOnly
 * since middleware runs before React hydration and can't access localStorage.
 *
 * ✅ PHASE 2: Cookie TTL now 60 min (was 15 min) to match access token TTL
 */
const setAccessToken = (accessToken: string) => {
  if (typeof window === "undefined") return;

  localStorage.setItem(ACCESS_KEY, accessToken);

  const isSecure = window.location.protocol === "https:";
  const expires = new Date(Date.now() + ACCESS_TOKEN_COOKIE_TTL_MS).toUTCString();
  document.cookie = `${ACCESS_KEY}=${encodeURIComponent(accessToken)}; expires=${expires}; path=/; SameSite=Lax${isSecure ? "; Secure" : ""}`;
};

const setRefreshToken = (refreshToken: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(REFRESH_KEY, refreshToken);
};

const setTokens = (accessToken: string, refreshToken?: string | null) => {
  setAccessToken(accessToken);
  if (refreshToken) setRefreshToken(refreshToken);
};

const removeAuthTokens = () => {
  if (typeof window === "undefined") return;

  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);

  document.cookie = `${ACCESS_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
  document.cookie = "rm_refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
};

// ─── TENANT CACHE ──────────────────────────────────────────────────────────
let cachedTenant: Tenant | null = null;
let tenantCacheTimestamp = 0;
const TENANT_CACHE_TTL = 5 * 60 * 1000;

async function fetchTenant(tenantId: number, forceRefresh = false): Promise<Tenant | null> {
  const now = Date.now();
  if (!forceRefresh && cachedTenant && now - tenantCacheTimestamp < TENANT_CACHE_TTL) {
    return cachedTenant;
  }
  try {
    const res = await apiClient.get<Tenant>(`/tenants/${tenantId}`);
    cachedTenant = res.data;
    tenantCacheTimestamp = now;
    return res.data;
  } catch {
    return null;
  }
}

function clearTenantCache() {
  cachedTenant = null;
  tenantCacheTimestamp = 0;
}

// ─── AUTH PROVIDER ─────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  // ✅ Single-flight refresh queue state
  const refreshPromiseRef = useRef<Promise<boolean> | null>(null);
  const refreshSubscribersRef = useRef<
    Array<{
      onSuccess: () => void;
      onFailure: () => void;
    }>
  >([]);

  const [state, setState] = useState<AuthState>({
    user: null,
    tenant: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  /**
   * ✅ SINGLE-FLIGHT REFRESH: only one refresh runs at a time.
   * Other 401s queue behind it and retry/reject when it completes.
   * Returns true if tokens rotated, false if refresh endpoint rejected (401).
   * Network errors retry once before failing.
   *
   * ✅ PHASE 2: Cross-tab broadcast now includes BOTH tokens (was only access)
   * This fixes the bug where Tab A rotates → Tab B's refresh token is revoked
   * → Tab B's next 401 → refresh with revoked token → 401 → logout
   */
  const rotateTokens = useCallback(async (): Promise<boolean> => {
    const refresh_token = getRefreshToken();
    if (!refresh_token) return false;

    try {
      const res = await apiClient.post<LoginResponse>("/auth/refresh", { refresh_token });
      const { access_token, refresh_token: new_refresh, user } = res.data;

      setTokens(access_token, new_refresh);
      const knownTenant = user.tenant_id && cachedTenant?.id === user.tenant_id ? cachedTenant : null;

      setState({
        user,
        tenant: knownTenant,
        token: access_token,
        isLoading: false,
        isAuthenticated: true,
      });

      // Tenant hydration is useful, but it must not delay retrying the
      // original request or make a valid login look like a failure.
      if (user.tenant_id) {
        void fetchTenant(user.tenant_id).then((tenant) => {
          if (tenant) setState((s) => ({ ...s, tenant }));
        });
      }

      // ✅ PHASE 2: Broadcast BOTH tokens so other tabs update their refresh tokens
      channel?.postMessage({
        type: "tokens_rotated",
        access_token,
        refresh_token: new_refresh,
      });
      return true;
    } catch (error: any) {
      // ✅ Retry once on network errors (not on 401/403 from backend)
      const isAuthFailure = error?.response?.status === 401 || error?.response?.status === 403;
      if (!isAuthFailure) {
        // Network blip or server 5xx — retry once after 1s
        await new Promise((resolve) => setTimeout(resolve, 1000));
        try {
          const retryRes = await apiClient.post<LoginResponse>("/auth/refresh", { refresh_token });
          const { access_token, refresh_token: new_refresh, user } = retryRes.data;

          setTokens(access_token, new_refresh);
          const knownTenant = user.tenant_id && cachedTenant?.id === user.tenant_id ? cachedTenant : null;

          setState({
            user,
            tenant: knownTenant,
            token: access_token,
            isLoading: false,
            isAuthenticated: true,
          });

          if (user.tenant_id) {
            void fetchTenant(user.tenant_id).then((tenant) => {
              if (tenant) setState((s) => ({ ...s, tenant }));
            });
          }

          // ✅ PHASE 2: Broadcast BOTH tokens
          channel?.postMessage({
            type: "tokens_rotated",
            access_token,
            refresh_token: new_refresh,
          });
          return true;
        } catch (retryError: any) {
          const retryWasAuthFailure = retryError?.response?.status === 401 || retryError?.response?.status === 403;
          if (retryWasAuthFailure) return false;
          // Preserve the session on transient backend/network failures. The
          // interceptor will surface the request failure without logging out.
          throw retryError;
        }
      }
      // Auth failure (401/403 from /auth/refresh) — refresh token is dead
      return false;
    }
  }, []);

  const refreshOnce = useCallback(async (): Promise<boolean> => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;

    const promise = rotateTokens().finally(() => {
      refreshPromiseRef.current = null;
    });
    refreshPromiseRef.current = promise;
    return promise;
  }, [rotateTokens]);

  // Register the actual refresh path used by Axios before protected screens
  // make requests. This was previously never registered, so the first access
  // token expiry caused an immediate client-side logout.
  useEffect(() => {
    registerRefreshHandler(async () => {
      const rotated = await refreshOnce();
      return rotated ? getAccessToken() : null;
    });
    return () => registerRefreshHandler(null);
  }, [refreshOnce]);

  /**
   * Queue a refresh request. If one is already in flight, wait for it.
   * Calls onSuccess if tokens rotated, onFailure if refresh definitively failed.
   */
  const refreshQueue = useCallback(
    (onSuccess: () => void, onFailure: () => void) => {
      refreshSubscribersRef.current.push({ onSuccess, onFailure });

      if (!refreshPromiseRef.current) {
        refreshOnce().then((success) => {
          const subscribers = refreshSubscribersRef.current;
          refreshSubscribersRef.current = [];

          subscribers.forEach(({ onSuccess, onFailure }) => {
            if (success) {
              onSuccess();
            } else {
              onFailure();
            }
          });

          return success;
        });
      }
    },
    [refreshOnce]
  );

  // Listen for cross-tab rotation broadcasts
  useEffect(() => {
    if (!channel) return;
    const handler = (event: MessageEvent) => {
      if (event.data.type === "tokens_rotated") {
        // ✅ PHASE 2: Update BOTH tokens (was only access token)
        setAccessToken(event.data.access_token);
        if (event.data.refresh_token) {
          setRefreshToken(event.data.refresh_token);
        }
      }
    };
    channel.addEventListener("message", handler);
    return () => channel.removeEventListener("message", handler);
  }, []);

  // When the signed-in person changes (sign-out, or another account), wipe
  // everything kept in memory from the last one: remembered lists and cached
  // dashboard data. Multi-agency safety: nothing of one agency may show for
  // the next person who signs in on this tab.
  const lastUserId = useRef<number | null>(null);
  const currentUserId = state.user?.id ?? null;
  useEffect(() => {
    const previous = lastUserId.current;
    lastUserId.current = currentUserId;
    if (previous !== null && previous !== currentUserId) {
      forgetPageMemory();
      getQueryClient().clear();
    }
  }, [currentUserId]);

  // Initialize auth on mount
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      const token = getAccessToken();

      if (!token) {
        if (isMounted) setState((s) => ({ ...s, isLoading: false }));
        return;
      }

      try {
        const res = await apiClient.get<User>("/auth/me");
        const user = res.data;
        // Show the app as soon as we know who this is. The agency's details
        // (name etc.) load next to it instead of before it, which saves one
        // full server round trip on every opening of the app.
        const knownTenant = user.tenant_id && cachedTenant?.id === user.tenant_id ? cachedTenant : null;
        if (isMounted) {
          setState({ user, tenant: knownTenant, token, isLoading: false, isAuthenticated: true });
        }
        if (user.tenant_id && !knownTenant) {
          void fetchTenant(user.tenant_id).then((tenant) => {
            if (tenant && isMounted) setState((s) => ({ ...s, tenant }));
          });
        }
      } catch {
        // Access token expired on mount — try refresh
        let rotated = false;
        try {
          rotated = await refreshOnce();
        } catch {
          // A service outage is not an authentication failure. Retain tokens
          // and let the user retry rather than forcing a login screen.
          if (isMounted) setState((s) => ({ ...s, isLoading: false }));
          return;
        }
        if (!rotated && isMounted) {
          removeAuthTokens();
          setState((s) => ({
            ...s,
            user: null,
            tenant: null,
            token: null,
            isLoading: false,
            isAuthenticated: false,
          }));
        }
      }
    };

    initAuth();
    return () => {
      isMounted = false;
    };
  }, [refreshOnce]);

  // When an admin changes this person (role, job title, suspension) or their
  // agency, pick it up quietly. A failed re-read changes nothing.
  const rereadMe = useCallback(async () => {
    try {
      const user = (await apiClient.get<User>("/auth/me", { skipToast: true })).data;
      const tenant = user.tenant_id ? await fetchTenant(user.tenant_id, true) : null;
      setState((s) => (s.isAuthenticated && s.user?.id === user.id ? { ...s, user, tenant: tenant ?? s.tenant } : s));
    } catch {
      // The next normal request handles an ended session.
    }
  }, []);
  useLiveRefresh(rereadMe, state.isAuthenticated, ["users", "tenant", "tenants"]);

  // Keep-alive: rotate tokens every 30 minutes
  useEffect(() => {
    if (!state.isAuthenticated) return;
    const intervalId = setInterval(() => {
      refreshOnce().catch((error) => {
        console.warn("[Auth] Background token refresh failed; session retained.", error);
      });
    }, KEEP_ALIVE_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [state.isAuthenticated, refreshOnce]);

  const finishSignIn = (data: LoginResponse) => {
    const { access_token, refresh_token, user } = data;

    setTokens(access_token, refresh_token);
    const knownTenant = user.tenant_id && cachedTenant?.id === user.tenant_id ? cachedTenant : null;
    setState({
      user,
      tenant: knownTenant,
      token: access_token,
      isLoading: false,
      isAuthenticated: true,
    });

    if (user.tenant_id) {
      void fetchTenant(user.tenant_id, true).then((tenant) => {
        if (tenant) setState((s) => ({ ...s, tenant }));
      });
    }

    if (user.role === "super_admin") router.push("/super-admin");
    else router.push("/dashboard");
  };

  const adoptSession = useCallback((data: LoginResponse) => {
    setTokens(data.access_token, data.refresh_token);
    channel?.postMessage({
      type: "tokens_rotated",
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });
    setState((s) => ({ ...s, user: data.user, token: data.access_token, isAuthenticated: true }));
  }, []);

  const updateUser = useCallback((user: User) => {
    setState((s) => ({ ...s, user }));
  }, []);

  const login = async (email: string, password: string, remember = false) => {
    const device = remember ? getRememberedDevice() : null;
    const res = await apiClient.post<LoginResponse | LoginCodeChallenge>(
      "/auth/login",
      { email, password, remember, ...(device ? { device_token: device } : {}) },
      { skipToast: true }
    );
    if ("code_required" in res.data) {
      // A remembered device that still gets a code is no longer remembered
      // (30 days passed, the email or password changed, or Remember me was unticked).
      if (getRememberedDevice()) setRememberedDevice(null);
      return res.data;
    }
    finishSignIn(res.data);
    return null;
  };

  const verifyCode = async (challenge: string, code: string, remember: boolean, replaceDeviceId?: number) => {
    const res = await apiClient.post<LoginResponse | DeviceLimit>(
      "/auth/verify-code",
      { challenge, code, remember, ...(replaceDeviceId ? { replace_device_id: replaceDeviceId } : {}) },
      { skipToast: true }
    );
    if ("device_limit" in res.data) return res.data;
    if (res.data.device_token) setRememberedDevice(res.data.device_token);
    finishSignIn(res.data);
    return null;
  };

  const logout = () => {
    const refresh_token = getRefreshToken();
    removeAuthTokens();
    clearTenantCache();
    setState({
      user: null,
      tenant: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
    });

    if (refresh_token) {
      apiClient.post("/auth/logout", { refresh_token }).catch(() => {});
    } else {
      apiClient.post("/auth/logout", {}).catch(() => {});
    }

    router.push("/login");
  };

  /**
   * ✅ Manual refresh (for UI buttons). Only logs out if refresh endpoint
   * definitively rejected (401/403), not on network errors.
   */
  const refresh = useCallback(async (): Promise<boolean> => {
    let ok = false;
    try {
      ok = await refreshOnce();
    } catch {
      // Transient backend/network failure; preserve local session state.
      return false;
    }
    if (!ok) {
      // Check if it was an auth failure (refresh token dead) vs network
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        // No refresh token — definitely logged out
        removeAuthTokens();
        clearTenantCache();
        setState({
          user: null,
          tenant: null,
          token: null,
          isLoading: false,
          isAuthenticated: false,
        });
      }
      // If refresh token still exists but rotation failed, it's likely a
      // network blip — don't logout, let the next request retry
    }
    return ok;
  }, [refreshOnce]);

  const refreshTenant = useCallback(async () => {
    if (!state.user?.tenant_id) return;
    const tenant = await fetchTenant(state.user.tenant_id, true);
    if (tenant) {
      setState((s) => ({ ...s, tenant }));
    }
  }, [state.user?.tenant_id]);

  return (
    <AuthContext.Provider
      value={{ ...state, login, verifyCode, logout, adoptSession, updateUser, refresh, refreshTenant, refreshQueue }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
