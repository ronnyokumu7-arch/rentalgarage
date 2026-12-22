// src/context/PartnerAuthProvider.tsx
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { DeviceLimit } from "@/lib/types";
import type { AxiosError } from "axios";
import { partnerAuthApi } from "@/lib/api/partnerAuth";
import { refreshPartnerSession } from "@/lib/partner/api-client";
import { PARTNER_HOME_PATH, PARTNER_LOGIN_PATH, safePartnerRedirect } from "@/lib/partner/routes";
import {
  clearPartnerTokens,
  getPartnerAccessToken,
  getPartnerDeviceToken,
  getPartnerRefreshToken,
  storePartnerDeviceToken,
  storePartnerTokens,
  broadcastPartnerSession,
  subscribePartnerSession,
} from "@/lib/partner/session";
import type {
  Partner,
  PartnerChangePasswordInput,
  PartnerCodeChallenge,
  PartnerContactInput,
  PartnerLoginInput,
  PartnerSetupInput,
  PartnerTokens,
  PartnerVerifyCodeInput,
} from "@/lib/partner/types";

interface PartnerAuthState {
  partner: Partner | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** The profile couldn't load for a temporary reason. Session kept; call retry(). */
  loadError: boolean;
}

interface PartnerAuthContextValue extends PartnerAuthState {
  /** Resolves with a challenge when an emailed code is needed, otherwise signs in. */
  login: (input: PartnerLoginInput, redirectTo?: string) => Promise<PartnerCodeChallenge | null>;
  /** Resolves with the device list at the device limit, otherwise signs in. */
  verifyCode: (input: PartnerVerifyCodeInput, redirectTo?: string) => Promise<DeviceLimit | null>;
  acceptInvite: (input: PartnerSetupInput) => Promise<void>;
  changePassword: (input: PartnerChangePasswordInput) => Promise<void>;
  updateContact: (input: PartnerContactInput) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => Promise<void>;
}

const PartnerAuthContext = createContext<PartnerAuthContextValue | null>(null);

const SIGNED_OUT: PartnerAuthState = {
  partner: null,
  isLoading: false,
  isAuthenticated: false,
  loadError: false,
};

const isAuthFailure = (error: unknown) => {
  const status = (error as AxiosError)?.response?.status;
  return status === 401 || status === 403;
};

export function PartnerAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<PartnerAuthState>({ ...SIGNED_OUT, isLoading: true });

  const signedIn = useCallback((tokens: PartnerTokens) => {
    storePartnerTokens(tokens.access_token, tokens.refresh_token);
    setState({ partner: tokens.partner, isLoading: false, isAuthenticated: true, loadError: false });
  }, []);

  const signOutLocally = useCallback(() => {
    clearPartnerTokens();
    setState(SIGNED_OUT);
  }, []);

  // Load the session: use the access token if present, otherwise try a silent
  // refresh (the access cookie lasts 1 hour, the refresh token 7 days).
  const bootstrap = useCallback(async () => {
    if (!getPartnerAccessToken() && !getPartnerRefreshToken()) {
      setState(SIGNED_OUT);
      return;
    }
    setState((s) => ({ ...s, isLoading: true, loadError: false }));
    try {
      if (!getPartnerAccessToken()) {
        const tokens = await refreshPartnerSession();
        if (!tokens) return signOutLocally();
        return signedIn(tokens);
      }
      // A 401 here is refreshed and retried by the partner API client.
      const partner = await partnerAuthApi.me();
      setState({ partner, isLoading: false, isAuthenticated: true, loadError: false });
    } catch (error) {
      if (isAuthFailure(error)) return signOutLocally();
      setState({ partner: null, isLoading: false, isAuthenticated: false, loadError: true });
    }
  }, [signedIn, signOutLocally]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  // Keep tabs in step: rotations update tokens, a sign-out anywhere signs out here.
  useEffect(
    () =>
      subscribePartnerSession((message) => {
        if (message.type === "tokens_rotated") {
          storePartnerTokens(message.access_token, message.refresh_token);
        } else {
          signOutLocally();
          router.replace(PARTNER_LOGIN_PATH);
        }
      }),
    [router, signOutLocally],
  );

  const login = useCallback(
    async (input: PartnerLoginInput, redirectTo?: string) => {
      const remembered = getPartnerDeviceToken();
      const result = await partnerAuthApi.login(remembered ? { ...input, device_token: remembered } : input);
      if ("code_required" in result) {
        // A remembered device that still gets a code is no longer remembered
        // (30 days passed, or the email or password changed).
        if (remembered) storePartnerDeviceToken(null);
        return result;
      }
      signedIn(result);
      router.replace(safePartnerRedirect(redirectTo));
      return null;
    },
    [router, signedIn],
  );

  const verifyCode = useCallback(
    async (input: PartnerVerifyCodeInput, redirectTo?: string) => {
      const tokens = await partnerAuthApi.verifyCode(input);
      if ("device_limit" in tokens) return tokens;
      if (tokens.device_token) storePartnerDeviceToken(tokens.device_token);
      signedIn(tokens);
      router.replace(safePartnerRedirect(redirectTo));
      return null;
    },
    [router, signedIn],
  );

  const acceptInvite = useCallback(
    async (input: PartnerSetupInput) => {
      signedIn(await partnerAuthApi.acceptInvite(input));
      router.replace(PARTNER_HOME_PATH);
    },
    [router, signedIn],
  );

  const changePassword = useCallback(
    async (input: PartnerChangePasswordInput) => {
      let tokens: PartnerTokens;
      try {
        tokens = await partnerAuthApi.changePassword(input);
      } catch (error) {
        // Too many wrong current passwords: the server locked the account and
        // ended every session. Let the form show why, then leave the portal.
        if ((error as AxiosError)?.response?.status === 429) {
          window.setTimeout(() => {
            signOutLocally();
            broadcastPartnerSession({ type: "signed_out" });
            router.replace(`${PARTNER_LOGIN_PATH}?reason=locked`);
          }, 2500);
        }
        throw error;
      }
      // The change invalidates every older token, so swap in the fresh pair.
      signedIn(tokens);
      broadcastPartnerSession({
        type: "tokens_rotated",
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      });
    },
    [router, signedIn, signOutLocally],
  );

  const updateContact = useCallback(async (input: PartnerContactInput) => {
    const partner = await partnerAuthApi.updateContact(input);
    setState((s) => ({ ...s, partner }));
  }, []);

  const logout = useCallback(async () => {
    try {
      await partnerAuthApi.logout();
    } catch {
      // Signing out locally must work even if the server can't be reached.
    }
    signOutLocally();
    broadcastPartnerSession({ type: "signed_out" });
    router.replace(PARTNER_LOGIN_PATH);
  }, [router, signOutLocally]);

  const value = useMemo<PartnerAuthContextValue>(
    () => ({ ...state, login, verifyCode, acceptInvite, changePassword, updateContact, logout, retry: bootstrap }),
    [state, login, verifyCode, acceptInvite, changePassword, updateContact, logout, bootstrap],
  );

  return <PartnerAuthContext.Provider value={value}>{children}</PartnerAuthContext.Provider>;
}

export function usePartnerAuth() {
  const ctx = useContext(PartnerAuthContext);
  if (!ctx) throw new Error("usePartnerAuth must be used inside PartnerAuthProvider");
  return ctx;
}
