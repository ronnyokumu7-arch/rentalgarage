// src/lib/always-light.ts
// Pages that always show the light theme, whatever theme the person picked in the app:
// sign-in screens and the pages people open from a link (invoices, contracts, invites).
// The theme only applies inside the signed-in app. The person's saved theme is untouched
// and comes back as soon as they're inside the app again.

const EXACT = new Set([
  "/login",
  "/forgot-password",
  "/reset-password",
  "/client/login",
  "/client/forgot-password",
  "/client/reset-password",
  "/client/setup",
  "/partner/login",
  "/partner/setup",
  "/partner/forgot-password",
  "/partner/reset-password",
  "/partner/confirm-email",
  "/accept-invite",
  "/invite",
  "/verify",
]);

/** Pages under these are opened from a link (/invoice/<token> and so on). */
const UNDER = ["/invite/", "/invoice/", "/contracts/view/", "/portal/", "/vetting/", "/car/", "/catalogue/"];

export function isAlwaysLight(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return EXACT.has(path) || UNDER.some((prefix) => path.startsWith(prefix));
}
