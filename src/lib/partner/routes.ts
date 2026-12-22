// src/lib/partner/routes.ts
// Partner portal routes. Plain module: shared by pages, the API client and
// the Next.js middleware, so the lists can't drift apart.

export const PARTNER_LOGIN_PATH = "/partner/login";
export const PARTNER_HOME_PATH = "/partner/dashboard";

/** Reachable without a partner session. */
export const PARTNER_PUBLIC_PATHS = [
  PARTNER_LOGIN_PATH,
  "/partner/setup",
  "/partner/forgot-password",
  "/partner/reset-password",
  "/partner/confirm-email",
];

export const isPartnerPath = (pathname: string) => pathname === "/partner" || pathname.startsWith("/partner/");

export const isPartnerPublicPath = (pathname: string) => PARTNER_PUBLIC_PATHS.includes(pathname);

/** Only same-portal paths may be used as a post-login destination. */
export function safePartnerRedirect(target: string | null | undefined): string {
  if (!target || !target.startsWith("/partner/") || target.startsWith("//")) return PARTNER_HOME_PATH;
  if (isPartnerPublicPath(target.split("?")[0])) return PARTNER_HOME_PATH;
  return target;
}
