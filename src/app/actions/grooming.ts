"use server";

import { revalidatePath } from "next/cache";
import { GroomingRecord } from "@/models/grooming-record.model";
import { Pet } from "@/models/pet.model";
import { groomingRecordSchema } from "@/lib/validations/health";
import { requireUser } from "@/lib/session";
import {
  findGroomerByEmail,
  isAdminEmail,
  requireGroomerUser,
} from "@/lib/roles";
import { toGroomingRecordDTO } from "@/lib/mappers";
import type { ActionResult, GroomingRecordDTO } from "@/types";

/**
 * The signed-in groomer writes up a visit: notes, before/after photos and the
 * service that was done. Owners can add a review afterwards.
 */
export async function upsertGroomingRecord(
  id: string | null,
  input: unknown
): Promise<ActionResult<GroomingRecordDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = groomingRecordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid grooming record.",
    };
  }

  const pet = await Pet.findById(parsed.data.petId);
  if (!pet) return { success: false, error: "Pet not found." };

  const groomer = await findGroomerByEmail(user.email);
  const isAdmin = isAdminEmail(user.email);
  const isGroomer = Boolean(groomer) || (await requireGroomerUser()) !== null;

  if (!isAdmin && !isGroomer) {
    return { success: false, error: "Only a groomer can write grooming records." };
  }

  const data = {
    ...parsed.data,
    ownerId: String(pet.ownerId),
    groomerId: groomer ? String(groomer._id) : "",
    groomerName: groomer?.name ?? user.name ?? "Groomer",
  };

  if (id) {
    const existing = await GroomingRecord.findById(id);
    if (!existing) return { success: false, error: "Record not found." };
    const ownerOrAdmin =
      existing.ownerId === user.id || existing.groomerId === user.id || isAdmin;
    if (!ownerOrAdmin) {
      return { success: false, error: "You cannot edit this record." };
    }
    existing.set(data);
    await existing.save();
    revalidatePath("/groomer/grooming");
    revalidatePath("/dashboard/grooming");
    return { success: true, data: toGroomingRecordDTO(existing, pet.name) };
  }

  const record = await GroomingRecord.create(data);
  revalidatePath("/groomer/grooming");
  revalidatePath("/dashboard/grooming");
  return { success: true, data: toGroomingRecordDTO(record, pet.name) };
}

/** Delete a grooming record — the groomer who wrote it, the owner or admin. */
export async function deleteGroomingRecord(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const record = await GroomingRecord.findById(id);
  if (!record) return { success: false, error: "Record not found." };

  const isAdmin = isAdminEmail(user.email);
  if (!isAdmin && record.ownerId !== user.id && record.groomerId !== user.id) {
    return { success: false, error: "You cannot delete this record." };
  }

  await GroomingRecord.deleteOne({ _id: id });
  revalidatePath("/groomer/grooming");
  revalidatePath("/dashboard/grooming");
  return { success: true };
}

/** The owner rates a completed grooming visit. */
export async function rateGroomingRecord(
  id: string,
  rating: number,
  review: string
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const record = await GroomingRecord.findOne({ _id: id, ownerId: user.id });
  if (!record) return { success: false, error: "Record not found." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { success: false, error: "Please choose a rating between 1 and 5." };
  }

  record.rating = rating;
  record.review = review.slice(0, 600);
  await record.save();
  revalidatePath("/dashboard/grooming");
  return { success: true };
}
