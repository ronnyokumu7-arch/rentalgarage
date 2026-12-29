// src/context/ClientAuthProvider.tsx
"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import apiClient from "@/lib/api-client";
import { clientsApi, type PortalClient } from "@/lib/api/clients";
import { clientPortalLoginApi } from "@/lib/api/clientPortalLogin";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

const CLIENT_TOKEN_KEY = "rm_client_token";
/** The agency last signed in to on this device (its login shortcut). */
export const CLIENT_TENANT_KEY = "rm_tenant_id";

interface ClientAuthState {
  client: PortalClient | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** True when the profile couldn't be loaded for a temporary reason
   *  (network/server). The session is kept; call retry(). */
  loadError: boolean;
}

interface ClientAuthContextType extends ClientAuthState {
  /** Finish signing in with the pass from the emailed code and the chosen agency. */
  loginWithTicket: (ticket: string, tenant_id: number) => Promise<void>;
  logout: () => void;
  changePassword: (current_password: string, new_password: string) => Promise<void>;
  /** Replace the client in state (e.g. after a profile edit). */
  updateClient: (client: PortalClient) => void;
  /** Re-load the profile after a temporary failure. */
  retry: () => Promise<void>;
}

const ClientAuthContext = createContext<ClientAuthContextType | null>(null);

const getToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CLIENT_TOKEN_KEY);
};

/** When the pass runs out (12 hours, or 30 days on a remembered device), read from the pass itself. */
const passExpiry = (token: string): Date => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof payload.exp === "number") return new Date(payload.exp * 1000);
  } catch {
    // Not readable: fall back to the shortest pass.
  }
  return new Date(Date.now() + 12 * 60 * 60 * 1000);
};

const setToken = (token: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(CLIENT_TOKEN_KEY, token);
  const isSecure = window.location.protocol === "https:";
  // The cookie is what requests read, so it must last exactly as long as the pass
  // (it was 60 minutes, which signed clients out early).
  const expires = passExpiry(token).toUTCString();
  document.cookie = `${CLIENT_TOKEN_KEY}=${encodeURIComponent(token)}; expires=${expires}; path=/; SameSite=Lax${isSecure ? "; Secure" : ""}`;
};

const removeToken = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CLIENT_TOKEN_KEY);
  document.cookie = `${CLIENT_TOKEN_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
};

// ─── Keep ONLY portal-safe fields in app state ───────────────────────────────
// The login response may carry more than the portal needs; never store it.
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

function toPortalClient(raw: Record<string, unknown>): PortalClient {
  return {
    id: Number(raw.id),
    tenant_id: Number(raw.tenant_id),
    first_name: str(raw.first_name),
    last_name: str(raw.last_name),
    full_name: str(raw.full_name),
    email: str(raw.email),
    phone: str(raw.phone),
    id_type: str(raw.id_type),
    id_number: str(raw.id_number),
    driving_arrangement: str(raw.driving_arrangement),
    status: str(raw.status),
    verification_status: str(raw.verification_status),
    tax_pin: str(raw.tax_pin),
    residential_address: str(raw.residential_address),
    work_address: str(raw.work_address),
    next_of_kin_name: str(raw.next_of_kin_name),
    next_of_kin_phone: str(raw.next_of_kin_phone),
    avatar_image: str(raw.avatar_image),
    is_portal_user: Boolean(raw.is_portal_user),
    last_login_at: str(raw.last_login_at),
    created_at: str(raw.created_at),
  };
}

export function ClientAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<ClientAuthState>({
    client: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
    loadError: false,
  });

  const bootstrap = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setState((s) => ({ ...s, isLoading: false }));
      return;
    }

    setState((s) => ({ ...s, isLoading: true, loadError: false }));
    try {
      const profile = await clientsApi.getMyProfile();
      setState({
        client: toPortalClient(profile as unknown as Record<string, unknown>),
        token,
        isLoading: false,
        isAuthenticated: true,
        loadError: false,
      });
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        // Session is genuinely dead (expired, suspended, portal access removed).
        removeToken();
        setState({
          client: null,
          token: null,
          isLoading: false,
          isAuthenticated: false,
          loadError: false,
        });
        router.replace("/client/login");
      } else {
        // Network blip or server error: keep the session, let the user retry.
        setState({
          client: null,
          token,
          isLoading: false,
          isAuthenticated: false,
          loadError: true,
        });
      }
    }
  }, [router]);

  useEffect(() => {
    void bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the agency changes this client (verification, details), pick it up
  // quietly. A failed re-read keeps the session and the screen as they are.
  const rereadClient = useCallback(async () => {
    try {
      const profile = await clientsApi.getMyProfile();
      setState((s) =>
        s.isAuthenticated ? { ...s, client: toPortalClient(profile as unknown as Record<string, unknown>) } : s
      );
    } catch {
      // The next normal request handles an ended session.
    }
  }, []);
  useLiveRefresh(rereadClient, state.isAuthenticated, ["clients"]);

  const startSession = (access_token: string, client: unknown) => {
    const portalClient = toPortalClient(client as Record<string, unknown>);
    setToken(access_token);
    localStorage.setItem(CLIENT_TENANT_KEY, String(portalClient.tenant_id));
    setState({
      client: portalClient,
      token: access_token,
      isLoading: false,
      isAuthenticated: true,
      loadError: false,
    });
    router.push("/client/dashboard");
  };

  const loginWithTicket = async (ticket: string, tenant_id: number) => {
    const { access_token, client } = await clientPortalLoginApi.complete(ticket, tenant_id);
    startSession(access_token, client);
  };

  const logout = () => {
    // Tell the server first (while this pass still works): it ends the portal on every device.
    // Fire-and-forget so signing out is instant even when offline.
    // The pass is attached here because the request goes out after it's cleared below.
    const pass = getToken();
    if (pass) {
      apiClient.post("/clients/me/logout", null, { headers: { Authorization: `Bearer ${pass}` } }).catch(() => {});
    }
    removeToken();
    setState({
      client: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
      loadError: false,
    });
    router.push("/client/login");
  };

  const changePassword = async (current_password: string, new_password: string) => {
    const res = await apiClient.patch(
      "/clients/me/password",
      { current_password, new_password },
      { skipToast: true }, // the card says it in place
    );
    // Other devices are signed out; this one keeps going on the fresh pass.
    const fresh = res.data?.access_token;
    if (typeof fresh === "string" && fresh) {
      setToken(fresh);
      setState((s) => ({ ...s, token: fresh }));
    }
  };

  const updateClient = useCallback((next: PortalClient) => {
    setState((s) => ({ ...s, client: next }));
  }, []);

  return (
    <ClientAuthContext.Provider
      value={{ ...state, loginWithTicket, logout, changePassword, updateClient, retry: bootstrap }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
}

export function useClientAuth() {
  const ctx = useContext(ClientAuthContext);
  if (!ctx) throw new Error("useClientAuth must be used inside ClientAuthProvider");
  return ctx;
}
