import { jsonOk } from "@/lib/http";
import { authConfigSummary } from "@/lib/auth";
import { backendName } from "@/lib/db";
import { isPushConfigured } from "@/lib/push";
import { isCloudinaryConfigured } from "@/services/media.service";
import { getSettings } from "@/services/settings.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, secret-free readiness probe. */
export async function GET() {
  const settings = await getSettings().catch(() => null);
  return jsonOk(
    {
      status: settings?.maintenanceMode ? "maintenance" : "ok",
      time: new Date().toISOString(),
      backend: backendName(),
      email: authConfigSummary.mailEnabled ? "resend" : "outbox",
      google: authConfigSummary.googleEnabled,
      media: isCloudinaryConfigured() ? "cloudinary" : "local-authenticated",
      push: isPushConfigured(),
      maintenanceMode: settings?.maintenanceMode ?? false,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
