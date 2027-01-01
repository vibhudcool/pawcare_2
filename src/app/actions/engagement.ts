"use server";

import { revalidatePath } from "next/cache";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireCouple } from "@/lib/session";
import { DEFAULT_TIMEZONE, safeTimeZone } from "@/lib/dates";
import { recordMood, todayMood } from "@/services/mood.service";
import { submitAnswer } from "@/services/questions.service";
import {
  createBucketItem,
  deleteBucketItem,
  toggleBucketComplete,
  updateBucketItem,
} from "@/services/bucket.service";
import { createSpecialEvent, deleteSpecialEvent } from "@/services/calendar.service";
import { sendAffection } from "@/services/affection.service";
import { moodEntrySchema, affectionSchema } from "@/validations/mood";
import { answerSchema } from "@/validations/question";
import { bucketCompleteSchema, bucketItemSchema } from "@/validations/bucket";
import { specialEventSchema } from "@/validations/calendar";
import type { ActionResult } from "@/types";

export async function saveMood(input: unknown): Promise<ActionResult> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(moodEntrySchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const timezone = safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE);
    await recordMood({ room, userId: user.id, timezone, payload: parsed.data });
    await todayMood(user.id, timezone);
    revalidatePath("/mood");
    revalidatePath("/dashboard");
    return ok(undefined, "Today's mood is saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function answerDailyQuestion(input: unknown): Promise<ActionResult> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(answerSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const result = await submitAnswer({
      room,
      userId: user.id,
      timezone: safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE),
      questionId: parsed.data.questionId,
      answer: parsed.data.answer,
    });
    if (result.status === "error") return fail(result.error);
    revalidatePath("/daily-question");
    return ok(undefined, "Answer saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveBucketItem(input: unknown): Promise<ActionResult> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(bucketItemSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    if (parsed.data.itemId) {
      const updated = await updateBucketItem({ id: parsed.data.itemId, room, payload: parsed.data });
      if (!updated) return fail("That dream could not be updated.");
      revalidatePath("/bucket-list");
      return ok(undefined, "Dream updated");
    }
    await createBucketItem({ room, userId: user.id, payload: parsed.data });
    revalidatePath("/bucket-list");
    return ok(undefined, "Added to your shared list");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function setBucketComplete(input: unknown): Promise<ActionResult> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(bucketCompleteSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const updated = await toggleBucketComplete({
      id: parsed.data.itemId,
      room,
      userId: user.id,
      timezone: safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE),
      completed: parsed.data.completed,
      photoUrl: parsed.data.photoUrl,
    });
    if (!updated) return fail("That dream is not in your list.");
    revalidatePath("/bucket-list");
    return ok(undefined, parsed.data.completed ? "One more dream made real" : "Moved back to dreaming");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeBucketItem(itemId: string): Promise<ActionResult> {
  try {
    const { room } = await requireCouple();
    const deleted = await deleteBucketItem(itemId, room);
    if (!deleted) return fail("That dream could not be removed.");
    revalidatePath("/bucket-list");
    return ok(undefined, "Removed from your list");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveSpecialEvent(input: unknown): Promise<ActionResult> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(specialEventSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await createSpecialEvent({ room, userId: user.id, payload: parsed.data });
    revalidatePath("/calendar");
    return ok(undefined, "Date added to your calendar");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeSpecialEvent(eventId: string): Promise<ActionResult> {
  try {
    const { room } = await requireCouple();
    const deleted = await deleteSpecialEvent(eventId, room);
    if (!deleted) return fail("That date could not be removed.");
    revalidatePath("/calendar");
    return ok(undefined, "Date removed");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function sendAffectionAction(input: unknown): Promise<ActionResult> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(affectionSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const sent = await sendAffection({
      room,
      userId: user.id,
      timezone: safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE),
      type: parsed.data.type,
      message: parsed.data.message ?? null,
    });
    if (!sent) return fail("You need a connected partner first.");
    revalidatePath("/dashboard");
    return ok(undefined, "Sent with love");
  } catch (error) {
    return fail(messageFor(error));
  }
}
