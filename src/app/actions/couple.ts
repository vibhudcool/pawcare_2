"use server";

import { revalidatePath } from "next/cache";

import { GENERIC_REQUEST_CONFIRMATION, fail, messageFor, ok, validate } from "@/lib/actions";
import { requireUser } from "@/lib/session";
import {
  acceptInvitation,
  cancelInvitation,
  disconnectRelationship,
  rejectInvitation,
  sendPartnerRequest,
  updateRoomSettings,
} from "@/services/couple.service";
import { disconnectSchema, invitationActionSchema, roomSettingsSchema, sendRequestSchema } from "@/validations/couple";
import type { ActionResult } from "@/types";

export async function sendConnectionRequest(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(sendRequestSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const result = await sendPartnerRequest({
      userId: user.id,
      partnerEmail: parsed.data.partnerEmail,
      partnerName: parsed.data.partnerName ?? null,
      message: parsed.data.message ?? null,
    });
    if (result.status === "error") return fail(result.error);
    revalidatePath("/connect-partner");
    // Always the same message: the endpoint must not reveal who has an account.
    return ok(undefined, GENERIC_REQUEST_CONFIRMATION);
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function acceptConnectionRequest(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(invitationActionSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const result = await acceptInvitation(user.id, parsed.data.invitationId);
    if (result.status === "error") return fail(result.error);
    revalidatePath("/dashboard");
    revalidatePath("/connect-partner");
    return ok(undefined, "You're connected. Your private room is ready.");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function rejectConnectionRequest(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(invitationActionSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const result = await rejectInvitation(user.id, parsed.data.invitationId);
    if (result.status === "error") return fail(result.error);
    revalidatePath("/connect-partner");
    return ok(undefined, "Request declined");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function cancelConnectionRequest(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(invitationActionSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const done = await cancelInvitation(user.id, parsed.data.invitationId);
    if (!done) return fail("That invitation is no longer pending.");
    revalidatePath("/connect-partner");
    return ok(undefined, "Invitation cancelled");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function disconnectPartner(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(disconnectSchema, input);
    if (!parsed.success) return fail(parsed.error);
    const result = await disconnectRelationship(user.id, parsed.data.confirmation);
    if (result.status === "error") return fail(result.error);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return ok(undefined, "Your shared room has been closed. Your own entries remain yours.");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveRoomSettings(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(roomSettingsSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const { getActiveRoom } = await import("@/services/couple.service");
    const room = await getActiveRoom(user.id);
    if (!room) return fail("You are not connected with a partner yet.");
    const updated = await updateRoomSettings(room._id, user.id, parsed.data);
    if (!updated) return fail("Those settings could not be saved.");
    revalidatePath("/settings");
    revalidatePath("/calendar");
    return ok(undefined, "Relationship settings saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}
