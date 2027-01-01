import { jsonError, jsonOk } from "@/lib/http";
import { apiUser } from "@/lib/session";
import { getActiveRoom } from "@/services/couple.service";
import { storeLocalUpload, validateUpload } from "@/services/media.service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return jsonError("Sign in to upload media.", 401);

  const room = await getActiveRoom(user.id);
  if (!room) return jsonError("Connect with your partner first.", 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Expected a multipart upload.", 400);
  }

  const file = form.get("file");
  const kind = String(form.get("kind") ?? "image");
  if (!(file instanceof File)) return jsonError("No file received.", 400);
  if (kind !== "image" && kind !== "video" && kind !== "audio") return jsonError("Unsupported media kind.", 400);

  const problem = validateUpload(kind, file.type || "application/octet-stream", file.size);
  if (problem) return jsonError(problem, 415);

  const bytes = Buffer.from(await file.arrayBuffer());
  const attachment = await storeLocalUpload({
    roomId: room._id,
    ownerId: user.id,
    kind,
    mimeType: file.type || "application/octet-stream",
    filename: file.name,
    bytes,
  });

  return jsonOk(attachment);
}
