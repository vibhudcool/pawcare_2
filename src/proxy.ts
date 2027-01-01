import { NextResponse, type NextRequest } from "next/server";

import { decide, hasSessionCookie, isPublicPath } from "@/lib/proxy-rules";

/**
 * Preliminary protection only.
 *
 * Next.js 16 runs this file on the edge for every request. It exists to make the
 * common case fast — bounce anonymous visitors away from private pages before a
 * server component boots — and to add a couple of defence-in-depth headers.
 *
 * It is deliberately NOT the authorization layer:
 *   · it cannot read the database, so it cannot know roles or room membership;
 *   · it trusts nothing but the presence of a cookie, which a client could forge;
 *   · every protected page/action/route re-checks `requireUser`, `requireCouple`,
 *     `requireAdmin`, or the service's own membership filter on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons/") ||
    pathname === "/sw.js" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/auth/")) return NextResponse.next();

  if (isPublicPath(pathname)) {
    const decision = decide(pathname, hasSessionCookie(request.cookies));
    if (decision.action === "redirect") return NextResponse.redirect(new URL(decision.to, request.url));
    return NextResponse.next();
  }

  const signedIn = hasSessionCookie(request.cookies);
  const decision = decide(pathname, signedIn);

  if (decision.action === "redirect") {
    // API clients get a machine-readable 401 instead of an HTML login page.
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
    }
    const url = new URL(decision.to, request.url);
    // Preserve the original query string for pages that need it (e.g. invite tokens).
    if (search && !url.search) url.search = search;
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  if (pathname.startsWith("/api/")) {
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
