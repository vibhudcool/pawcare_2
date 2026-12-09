"use server";

import { revalidatePath } from "next/cache";
import { Reminder } from "@/models/reminder.model";
import { reminderSchema } from "@/lib/validations/health";
import { requireOwnedPet } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { toReminderDTO } from "@/lib/mappers";
import type { ActionResult, ReminderDTO } from "@/types";

/** Add a health reminder (deworming, medication, check-up…). */
export async function createReminder(
  input: unknown
): Promise<ActionResult<ReminderDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reminder details.",
    };
  }

  const pet = await requireOwnedPet(parsed.data.petId);
  if (!pet) return { success: false, error: "Please select one of your pets." };

  const reminder = await Reminder.create({ ...parsed.data, ownerId: user.id });
  revalidatePath("/dashboard/reminders");
  return { success: true, data: toReminderDTO(reminder, pet.name) };
}

/** Edit a reminder. */
export async function updateReminder(
  id: string,
  input: unknown
): Promise<ActionResult<ReminderDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reminder details.",
    };
  }

  const existing = await Reminder.findOne({ _id: id, ownerId: user.id });
  if (!existing) return { success: false, error: "Reminder not found." };

  const pet = await requireOwnedPet(parsed.data.petId);
  if (!pet) return { success: false, error: "Please select one of your pets." };

  existing.set({ ...parsed.data });
  existing.status = "pending";
  existing.completedAt = null;
  await existing.save();
  revalidatePath("/dashboard/reminders");
  return { success: true, data: toReminderDTO(existing, pet.name) };
}

/** Mark a reminder done (or reopen it). */
export async function setReminderStatus(
  id: string,
  status: "pending" | "completed"
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const reminder = await Reminder.findOne({ _id: id, ownerId: user.id });
  if (!reminder) return { success: false, error: "Reminder not found." };

  reminder.status = status;
  reminder.completedAt = status === "completed" ? new Date() : null;
  await reminder.save();
  revalidatePath("/dashboard/reminders");
  return { success: true };
}

/** Delete a reminder. */
export async function deleteReminder(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const result = await Reminder.deleteOne({ _id: id, ownerId: user.id });
  if (!result.deletedCount) {
    return { success: false, error: "Reminder not found." };
  }
  revalidatePath("/dashboard/reminders");
  return { success: true };
}
