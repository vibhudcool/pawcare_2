"use server";

import { revalidatePath } from "next/cache";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireCouple } from "@/lib/session";
import { DEFAULT_TIMEZONE, safeTimeZone } from "@/lib/dates";
import {
  createFutureLetter,
  createOpenWhenLetter,
  deleteLetter,
  openLetter,
} from "@/services/letters.service";
import { letterOpenSchema, loveLetterSchema, openWhenSchema } from "@/validations/letter";
import type { ActionResult } from "@/types";

export async function writeFutureLetter(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(loveLetterSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const letter = await createFutureLetter({
      room,
      userId: user.id,
      timezone: safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE),
      title: parsed.data.title,
      content: parsed.data.content,
      unlockAt: parsed.data.unlockAt,
      attachments: parsed.data.attachments,
      template: parsed.data.template ?? null,
    });
    revalidatePath("/letters");
    return ok({ id: letter._id }, "Your letter is sealed and waiting");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function writeOpenWhenLetter(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { user, room, profile } = await requireCouple();
    const parsed = validate(openWhenSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const letter = await createOpenWhenLetter({
      room,
      userId: user.id,
      timezone: safeTimeZone(room.timezone ?? profile.timezone ?? DEFAULT_TIMEZONE),
      title: parsed.data.title,
      content: parsed.data.content,
      category: parsed.data.openWhenCategory,
      attachments: parsed.data.attachments,
    });
    revalidatePath("/open-when");
    return ok({ id: letter._id }, "Letter added to their quiet shelf");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function openSealedLetter(input: unknown): Promise<ActionResult<{ content: string }>> {
  try {
    const { user, room } = await requireCouple();
    const parsed = validate(letterOpenSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const letter = await openLetter(parsed.data.letterId, room, user.id);
    if (!letter) return fail("This letter is still sealed, or it isn't yours to open.");
    revalidatePath("/letters");
    revalidatePath("/open-when");
    return ok({ content: letter.content });
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function removeLetter(letterId: string): Promise<ActionResult> {
  try {
    const { user } = await requireCouple();
    const deleted = await deleteLetter(letterId, user.id);
    if (!deleted) return fail("Letters that have been read stay in your story.");
    revalidatePath("/letters");
    revalidatePath("/open-when");
    return ok(undefined, "Letter deleted");
  } catch (error) {
    return fail(messageFor(error));
  }
}
