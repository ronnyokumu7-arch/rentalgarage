// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isPartnerPath, isPartnerPublicPath, PARTNER_HOME_PATH, PARTNER_LOGIN_PATH } from "@/lib/partner/routes";

// ─── ROUTE CLASSIFICATION ─────────────────────────────────────────────────
const PUBLIC_ROUTES = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/verify",
  "/invite/",
  "/vetting/",
  "/contracts/view/",
  "/invoice/",
  "/commission/pay",
  "/portal/",             // ✅ Public quotation portal (token links)
  "/client/login",        // ✅ Client portal login
  "/client/setup",        // ✅ Client portal first-time setup
];

// ✅ Client portal routes that require authentication
const CLIENT_PORTAL_ROUTES = [
  "/client/dashboard",
  "/client/bookings",
  "/client/drivers",
  "/client/profile",
];

// Protected routes that require authentication
const AUTH_ROUTES = ["/dashboard", "/super-admin", "/investor"];

// ─── ATTACK PATTERNS ──────────────────────────────────────────────────────
const ATTACK_PATTERNS: RegExp[] = [
  /wp-.*\.php$/i,
  /xmlrpc\.php$/i,
  /adminer\.php$/i,
  /phpmyadmin/i,
  /\.php$/i,
  /shell\.php$/i,
  /c99\.php$/i,
  /r57\.php$/i,
  /\.env$/i,
  /\.git/i,
  /\.svn/i,
  /composer\.json$/i,
  /\.bak$/i,
  /\.old$/i,
  /\.sql$/i,
  /\.DS_Store$/i,
  /Thumbs\.db$/i,
  /this_is_a_new_hello_world/i,
  /222\.php$/i,
];

// ─── BAD BOT PATTERNS ─────────────────────────────────────────────────────
const BAD_BOTS: RegExp[] = [
  /python-requests/i,
  /curl\/\d/i,
  /wget/i,
  /scrapy/i,
  /nikto/i,
  /sqlmap/i,
  /masscan/i,
  /nmap/i,
  /havij/i,
  /libwww-perl/i,
];

// ─── JWT VALIDATION ───────────────────────────────────────────────────────
function validateJWT(token: string): {
  valid: boolean;
  expired: boolean;
  type?: string;
  sub_type?: string;
} {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return { valid: false, expired: false };

    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    const now = Math.floor(Date.now() / 1000);
    const expired = payload.exp && payload.exp < now;

    return {
      valid: true,
      expired,
      type: payload.type,
      sub_type: payload.sub_type,
    };
  } catch {
    return { valid: false, expired: false };
  }
}

// ─── STATIC FILE DETECTION ────────────────────────────────────────────────
function isStaticAsset(pathname: string): boolean {
  return /\.(ico|png|jpg|jpeg|gif|svg|webp|css|js|woff|woff2|ttf|eot|map)$/.test(pathname);
}

// ─── COOKIE NAME CONFIG ───────────────────────────────────────────────────
const AUTH_COOKIE_NAME = process.env.NEXT_PUBLIC_AUTH_COOKIE || "rm_token";
const CLIENT_AUTH_COOKIE_NAME = "rm_client_token";
const PARTNER_AUTH_COOKIE_NAME = "rm_partner_token";

// ─── PARTNER PORTAL GATE ──────────────────────────────────────────────────
// Self-contained: only the partner cookie counts here, and staff/client
// cookies are never consulted. The backend remains the real authority; this
// just avoids rendering portal pages for visitors with no partner session.
function noStoreRedirect(url: URL) {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  return response;
}

function partnerGate(request: NextRequest, pathname: string): NextResponse {
  const token = request.cookies.get(PARTNER_AUTH_COOKIE_NAME)?.value;
  const check = token ? validateJWT(token) : { valid: false, expired: false };
  const hasSession =
    check.valid && !check.expired && check.type === "access" && check.sub_type === "partner";

  let response: NextResponse;
  if (isPartnerPublicPath(pathname)) {
    response =
      pathname === PARTNER_LOGIN_PATH && hasSession
        ? noStoreRedirect(new URL(PARTNER_HOME_PATH, request.url))
        : NextResponse.next();
  } else if (!hasSession) {
    // The login page restores a saved session silently and comes back here.
    const loginUrl = new URL(PARTNER_LOGIN_PATH, request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    response = noStoreRedirect(loginUrl);
  } else {
    response = NextResponse.next();
  }

  if (token && !hasSession) response.cookies.delete(PARTNER_AUTH_COOKIE_NAME);
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get("user-agent") || "";

  // ── LAYER 1: Attack Pattern Block ──────────────────────────────────────
  for (const pattern of ATTACK_PATTERNS) {
    if (pattern.test(pathname)) {
      return new NextResponse(null, { status: 404 });
    }
  }

  // ── LAYER 2: Bot Protection ────────────────────────────────────────────
  for (const botPattern of BAD_BOTS) {
    if (botPattern.test(userAgent)) {
      return new NextResponse(null, { status: 403 });
    }
  }

  // ── LAYER 3: Static Files Bypass ───────────────────────────────────────
  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    isStaticAsset(pathname)
  ) {
    return NextResponse.next();
  }

  // ── LAYER 3b: Partner portal (own cookie, own rules) ─────────────────────
  if (isPartnerPath(pathname)) {
    return partnerGate(request, pathname);
  }

  // ── LAYER 4: JWT Validation (Staff + Client) ───────────────────────────
  const staffToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const clientToken = request.cookies.get(CLIENT_AUTH_COOKIE_NAME)?.value;

  const staffValidation = staffToken
    ? validateJWT(staffToken)
    : { valid: false, expired: false };
  const clientValidation = clientToken
    ? validateJWT(clientToken)
    : { valid: false, expired: false };

  const isValidStaffToken =
    staffValidation.valid &&
    !staffValidation.expired &&
    staffValidation.type === "access";

  const isValidClientToken =
    clientValidation.valid &&
    !clientValidation.expired &&
    clientValidation.type === "access" &&
    clientValidation.sub_type === "client";

  // Clear expired/invalid tokens
  if (
    staffToken &&
    (staffValidation.expired ||
      (staffValidation.valid && staffValidation.type !== "access"))
  ) {
    const response = NextResponse.next();
    response.cookies.delete(AUTH_COOKIE_NAME);
    return response;
  }

  if (
    clientToken &&
    (clientValidation.expired ||
      (clientValidation.valid &&
        (clientValidation.type !== "access" ||
          clientValidation.sub_type !== "client")))
  ) {
    const response = NextResponse.next();
    response.cookies.delete(CLIENT_AUTH_COOKIE_NAME);
    return response;
  }

  // ── LAYER 5: Route Protection ──────────────────────────────────────────
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const isClientPortalRoute = CLIENT_PORTAL_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  // Redirect authenticated staff away from login
  if (isPublicRoute && isValidStaffToken && pathname === "/login") {
    const redirectUrl = new URL("/dashboard", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // Redirect authenticated client away from client login
  if (pathname === "/client/login" && isValidClientToken) {
    const redirectUrl = new URL("/client/dashboard", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // Redirect authenticated client away from client setup
  if (pathname === "/client/setup" && isValidClientToken) {
    const redirectUrl = new URL("/client/dashboard", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // Protect staff dashboard routes
  if (isAuthRoute && !isValidStaffToken) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("callbackUrl", pathname);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // Protect client portal routes
  if (isClientPortalRoute && !isValidClientToken) {
    const redirectUrl = new URL("/client/login", request.url);
    redirectUrl.searchParams.set("callbackUrl", pathname);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // Block staff tokens from accessing client portal
  if (isClientPortalRoute && isValidStaffToken && !isValidClientToken) {
    const redirectUrl = new URL("/client/login", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // Block client tokens from accessing staff dashboard
  if (isAuthRoute && isValidClientToken && !isValidStaffToken) {
    const redirectUrl = new URL("/client/login", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  }

  // ── LAYER 6: Pass Through ──────────────────────────────────────────────
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
