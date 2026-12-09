import { cache } from "react";
import { headers } from "next/headers";
import { getAuth } from "./auth";

/**
 * Returns the current Better Auth session (or null) on the server.
 * Cached per request, so a layout and its page (or several server actions
 * helpers) share one session lookup instead of one each.
 */
export const getSession = cache(async () => {
  const auth = await getAuth();
  const requestHeaders = await headers();
  return auth.api.getSession({ headers: requestHeaders });
});

export async function requireUser() {
  const session = await getSession();
  return session?.user ?? null;
}
