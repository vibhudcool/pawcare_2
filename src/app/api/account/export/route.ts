import { apiUser } from "@/lib/session";
import { exportAccountData } from "@/services/export.service";

export const runtime = "nodejs";

/**
 * GDPR-style personal export. Only ever returns the signed-in member's own
 * content plus shared content they can already read.
 */
export async function GET() {
  const user = await apiUser();
  if (!user) return new Response("Unauthorised", { status: 401 });

  const data = await exportAccountData(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="between-us-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
