"use server";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireCouple } from "@/lib/session";
import { createUploadIntent, recordCloudinaryAsset } from "@/services/media.service";
import { mediaUploadIntentSchema } from "@/validations/calendar";
import type { ActionResult } from "@/types";

export async function requestUploadIntent(input: unknown): Promise<ActionResult<ReturnType<typeof createUploadIntent>>> {
  try {
    const { room } = await requireCouple();
    const parsed = validate(mediaUploadIntentSchema, input);
    if (!parsed.success) return fail(parsed.error);
    return ok(createUploadIntent(room._id, parsed.data.kind));
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function confirmCloudinaryAsset(input: {
  kind: "image" | "video" | "audio";
  url: string;
  publicId: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  title?: string;
}): Promise<ActionResult> {
  try {
    const { user, room } = await requireCouple();
    const asset = await recordCloudinaryAsset({
      roomId: room._id,
      ownerId: user.id,
      kind: input.kind,
      url: input.url,
      publicId: input.publicId,
      mimeType: input.mimeType,
      size: input.size,
      width: input.width,
      height: input.height,
      duration: input.duration,
      title: input.title,
    });
    if (!asset) return fail("That media URL is not a trusted Cloudinary asset.");
    return ok(undefined, "Media attached");
  } catch (error) {
    return fail(messageFor(error));
  }
}
