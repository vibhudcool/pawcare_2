"use server";

import { revalidatePath } from "next/cache";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireCouple } from "@/lib/session";
import { DEFAULT_TIMEZONE, safeTimeZone } from "@/lib/dates";
import {
  createAlbum,
  createMemory,
  deleteAlbum,
  deleteMemory,
  toggleMemoryFavorite,
  updateMemory,
} from "@/services/memories.service";
import { albumSchema, memorySchema } from "@/validations/memory";
import type { ActionResult } from "@/types";

export async function saveMemory(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(memorySchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const timezone = safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE);
    const memory = await createMemory({ room, userId: user.id, timezone, payload: parsed.data });
    revalidatePath("/memories");
    revalidatePath("/dashboard");
    revalidatePath("/on-this-day");
    return ok({ id: memory._id }, "Memory saved to your timeline");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function editMemory(memoryId: string, input: unknown): Promise<ActionResult> {
  try {
    const { room } = await requireCouple();
    const parsed = validate(memorySchema.partial(), input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const updated = await updateMemory({ memoryId, room, userId: "", payload: parsed.data });
    if (!updated) return fail("That memory could not be updated.");
    revalidatePath("/memories");
    return ok(undefined, "Memory updated");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function toggleMemoryFavoriteAction(memoryId: string): Promise<ActionResult> {
  try {
    const { room } = await requireCouple();
    const updated = await toggleMemoryFavorite(memoryId, room);
    if (!updated) return fail("That memory is not in your room.");
    revalidatePath("/memories");
    return ok(undefined, updated.isFavorite ? "Added to favourites" : "Removed from favourites");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeMemory(memoryId: string): Promise<ActionResult> {
  try {
    const { user, room } = await requireCouple();
    const deleted = await deleteMemory(memoryId, room, user.id);
    if (!deleted) return fail("That memory could not be deleted.");
    revalidatePath("/memories");
    return ok(undefined, "Memory deleted");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveAlbum(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(albumSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const album = await createAlbum({
      room,
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      coverUrl: parsed.data.coverUrl ?? null,
    });
    revalidatePath("/albums");
    return ok({ id: album._id }, "Album created");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeAlbum(albumId: string): Promise<ActionResult> {
  try {
    const { room } = await requireCouple();
    const deleted = await deleteAlbum(albumId, room);
    if (!deleted) return fail("That album could not be deleted.");
    revalidatePath("/albums");
    return ok(undefined, "Album deleted");
  } catch (error) {
    return fail(messageFor(error));
  }
}
