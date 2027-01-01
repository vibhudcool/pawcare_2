import fs from "node:fs";

import { apiUser } from "@/lib/session";
import { getActiveRoom } from "@/services/couple.service";
import { getLocalAsset } from "@/services/media.service";

export const runtime = "nodejs";

/**
 * Membership-checked media delivery. There is no public path to a private
 * photo or voice note: the requester must be signed in and must belong to the
 * room that owns the asset.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return new Response("Unauthorised", { status: 401 });

  const { id } = await context.params;
  const room = await getActiveRoom(user.id);
  if (!room) return new Response("Forbidden", { status: 403 });

  const asset = await getLocalAsset(id, room);
  if (!asset) return new Response("Not found", { status: 404 });

  const data = fs.readFileSync(asset.filePath);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": asset.asset.mimeType,
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": `inline; filename="${asset.asset.publicId}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
