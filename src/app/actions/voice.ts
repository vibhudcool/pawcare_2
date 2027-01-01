"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireCouple } from "@/lib/session";
import { assetBelongsToRoom } from "@/services/media.service";
import { createVoiceMemory, deleteVoiceMemory } from "@/services/voice.service";
import type { ActionResult } from "@/types";

const voiceSchema = z.object({
  title: z.string().trim().min(1, "Give this recording a name").max(120),
  url: z.string().min(1),
  publicId: z.string().min(1),
  duration: z.number().min(0).max(60 * 30),
});

const deleteSchema = z.object({ id: z.string().min(1) });

export async function saveVoiceMemory(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(voiceSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

    // The recording must already belong to this room: a client can never point a
    // voice memory at someone else's asset.
    const owned = await assetBelongsToRoom(parsed.data.publicId, room);
    if (!owned) return fail("Upload the recording again — we could not verify that file.");

    const voice = await createVoiceMemory({
      room,
      userId: user.id,
      title: parsed.data.title,
      url: parsed.data.url,
      publicId: parsed.data.publicId,
      duration: parsed.data.duration,
    });
    revalidatePath("/voice-memories");
    revalidatePath("/dashboard");
    return ok({ id: voice._id }, "Voice memory saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeVoiceMemory(input: unknown): Promise<ActionResult> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(deleteSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const deleted = await deleteVoiceMemory(parsed.data.id, room, user.id);
    if (!deleted) return fail("That recording could not be found in your room.");
    revalidatePath("/voice-memories");
    return ok(undefined, "Recording deleted");
  } catch (error) {
    return fail(messageFor(error));
  }
}
