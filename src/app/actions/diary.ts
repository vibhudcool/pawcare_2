"use server";

import { revalidatePath } from "next/cache";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireCouple } from "@/lib/session";
import {
  commentOnEntry,
  createDiaryEntry,
  deleteComment,
  deleteDiaryEntry,
  reactToEntry,
  saveDraft,
  toggleFavorite,
  updateDiaryEntry,
} from "@/services/diary.service";
import { DEFAULT_TIMEZONE, safeTimeZone } from "@/lib/dates";
import { commentSchema, diaryEntrySchema, draftSaveSchema, reactionSchema } from "@/validations/diary";
import type { ActionResult } from "@/types";

export async function saveDiaryEntry(input: unknown): Promise<ActionResult<{ id: string; milestone: number | null }>> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(diaryEntrySchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const timezone = safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE);

    const result = parsed.data.entryId
      ? await updateDiaryEntry({
          entryId: parsed.data.entryId,
          room,
          userId: user.id,
          timezone,
          payload: parsed.data,
        })
      : await createDiaryEntry({ room, userId: user.id, timezone, payload: parsed.data });

    revalidatePath("/diary");
    revalidatePath("/dashboard");
    revalidatePath("/streaks");
    revalidatePath(`/diary/${result.entry._id}`);
    return ok(
      { id: result.entry._id, milestone: result.milestone },
      result.published ? "Your page is saved" : "Draft saved",
    );
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function autosaveDraft(input: unknown): Promise<ActionResult<{ id: string; savedAt: string }>> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(draftSaveSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const timezone = safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE);
    const entry = await saveDraft({ room, userId: user.id, timezone, payload: parsed.data });
    return ok({ id: entry._id, savedAt: new Date().toISOString() }, "Draft autosaved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeDiaryEntry(entryId: string): Promise<ActionResult> {
  try {
    const { user } = await requireCouple();
    const deleted = await deleteDiaryEntry(entryId, user.id);
    if (!deleted) return fail("That entry could not be deleted.");
    revalidatePath("/diary");
    return ok(undefined, "Entry deleted");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function favoriteDiaryEntry(entryId: string): Promise<ActionResult<{ isFavorite: boolean }>> {
  try {
    const { user } = await requireCouple();
    const updated = await toggleFavorite(entryId, user.id);
    if (!updated) return fail("That entry is not yours.");
    revalidatePath("/diary");
    revalidatePath(`/diary/${entryId}`);
    return ok({ isFavorite: updated.isFavorite }, updated.isFavorite ? "Added to favourites" : "Removed from favourites");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function reactDiaryEntry(input: unknown): Promise<ActionResult<{ emoji: string | null }>> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(reactionSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const result = await reactToEntry({ entryId: parsed.data.entryId, emoji: parsed.data.emoji, room, userId: user.id });
    if (result.status === "error") return fail(result.error);
    revalidatePath(`/diary/${parsed.data.entryId}`);
    revalidatePath("/partner-diary");
    return ok({ emoji: result.emoji });
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function addDiaryComment(input: unknown): Promise<ActionResult> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(commentSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const result = await commentOnEntry({ entryId: parsed.data.entryId, body: parsed.data.body, room, userId: user.id });
    if (result.status === "error") return fail(result.error);
    revalidatePath(`/diary/${parsed.data.entryId}`);
    revalidatePath("/partner-diary");
    return ok(undefined, "Comment added");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeDiaryComment(commentId: string, entryId: string): Promise<ActionResult> {
  try {
    const { user } = await requireCouple();
    const deleted = await deleteComment(commentId, user.id);
    if (!deleted) return fail("That comment is not yours.");
    revalidatePath(`/diary/${entryId}`);
    return ok(undefined, "Comment removed");
  } catch (error) {
    return fail(messageFor(error));
  }
}
