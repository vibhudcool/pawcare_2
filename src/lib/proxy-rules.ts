/**
 * Route rules for the preliminary edge guard.
 *
 * These rules are a *cheap* first pass only: they check whether a session
 * cookie exists. They never decide authorization. Every page, Server Action and
 * Route Handler re-checks the session, the role and the couple-room membership
 * on the server against the database — that is the real gate. Keeping the rules
 * declarative here makes it obvious what the proxy does and does not protect.
 */

export const PUBLIC_PATHS = [
  "/",
  "/about",
  "/privacy",
  "/terms",
  "/offline",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/suspended",
  "/manifest.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
] as const;

export const PUBLIC_PREFIXES = ["/icons/", "/_next/", "/api/auth/"] as const;

/** Signed-in members only. */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/diary",
  "/partner-diary",
  "/memories",
  "/albums",
  "/streaks",
  "/achievements",
  "/letters",
  "/open-when",
  "/mood",
  "/daily-question",
  "/bucket-list",
  "/calendar",
  "/voice-memories",
  "/on-this-day",
  "/rewind",
  "/notifications",
  "/profile",
  "/settings",
  "/support",
  "/connect-partner",
  "/onboarding",
  "/admin",
  "/api/media",
  "/api/account",
] as const;

export function isPublicPath(pathname: string): boolean {
  if ((PUBLIC_PATHS as readonly string[]).includes(pathname)) return true;
  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;
  // Marketing + auth pages nested one level deep (e.g. /reset-password?token=…).
  return false;
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export type ProxyDecision =
  | { action: "next" }
  | { action: "redirect"; to: string };

/**
 * Better Auth stores the session in a cookie whose name depends on the
 * environment (secure prefix on HTTPS), so match on the suffix.
 */
export function hasSessionCookie(cookies: { getAll: () => Array<{ name: string }> }): boolean {
  return cookies.getAll().some((cookie) => cookie.name.includes("session_token"));
}

export function decide(pathname: string, signedIn: boolean): ProxyDecision {
  if (pathname.startsWith("/admin") && !signedIn) {
    return { action: "redirect", to: `/login?next=${encodeURIComponent(pathname)}` };
  }
  if (isProtectedPath(pathname) && !signedIn) {
    return { action: "redirect", to: `/login?next=${encodeURIComponent(pathname)}` };
  }
  if (signedIn && (pathname === "/login" || pathname === "/register")) {
    return { action: "redirect", to: "/dashboard" };
  }
  return { action: "next" };
}
