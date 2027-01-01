import { jsonError, jsonOk } from "@/lib/http";
import { runScheduledJobs } from "@/services/notifications.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Hourly job runner (Vercel Cron or any scheduler).
 *
 * Protect it in production with CRON_SECRET:
 *   Authorization: Bearer $CRON_SECRET   (or ?secret=…)
 * In development it runs unguarded so you can trigger it by hand.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = request.headers.get("authorization") ?? "";
    const token = header.replace(/^Bearer\s+/i, "") || new URL(request.url).searchParams.get("secret") || "";
    if (token !== secret) return jsonError("Unauthorised", 401);
  } else if (process.env.NODE_ENV === "production") {
    return jsonError("CRON_SECRET is not configured", 503);
  }

  const result = await runScheduledJobs();
  return jsonOk(result);
}
