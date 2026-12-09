"use server";

import { revalidatePath } from "next/cache";
import { HealthRecord } from "@/models/health-record.model";
import { healthRecordSchema } from "@/lib/validations/health";
import { requirePetAccess } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { toHealthRecordDTO } from "@/lib/mappers";
import type { ActionResult, HealthRecordDTO } from "@/types";

/** Create a health record. Owners and veterinarians may write records. */
export async function createHealthRecord(
  input: unknown
): Promise<ActionResult<HealthRecordDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = healthRecordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid record details.",
    };
  }

  const access = await requirePetAccess(parsed.data.petId);
  if (!access) return { success: false, error: "Pet not found." };
  if (!access.canEditHealth) {
    return { success: false, error: "You cannot add medical records." };
  }

  // A veterinarian can only write records for a pet they actually attend.
  if (access.role === "vet") {
    const record = await HealthRecord.create({
      ...parsed.data,
      ownerId: String(access.pet.ownerId),
      createdByUserId: user.id,
      createdByName: user.name ?? "Veterinarian",
    });
    revalidatePath(`/dashboard/pets/${parsed.data.petId}`);
    return { success: true, data: toHealthRecordDTO(record, access.pet.name) };
  }

  const record = await HealthRecord.create({
    ...parsed.data,
    ownerId: user.id,
    createdByUserId: user.id,
    createdByName: user.name ?? "Owner",
  });
  revalidatePath(`/dashboard/pets/${parsed.data.petId}`);
  return { success: true, data: toHealthRecordDTO(record, access.pet.name) };
}

/** Update an existing record. Only the author, the owner or the admin. */
export async function updateHealthRecord(
  id: string,
  input: unknown
): Promise<ActionResult<HealthRecordDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = healthRecordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid record details.",
    };
  }

  const existing = await HealthRecord.findById(id);
  if (!existing) return { success: false, error: "Record not found." };

  const access = await requirePetAccess(String(existing.petId));
  if (!access) return { success: false, error: "Pet not found." };
  if (!access.canEditHealth) {
    return { success: false, error: "You cannot edit medical records." };
  }

  existing.set({
    ...parsed.data,
    ownerId: String(access.pet.ownerId),
  });
  await existing.save();
  revalidatePath(`/dashboard/pets/${String(existing.petId)}`);
  return {
    success: true,
    data: toHealthRecordDTO(existing, access.pet.name),
  };
}

/** Delete a record — owner or the vet who wrote it. */
export async function deleteHealthRecord(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const record = await HealthRecord.findById(id);
  if (!record) return { success: false, error: "Record not found." };

  const access = await requirePetAccess(String(record.petId));
  if (!access) return { success: false, error: "Pet not found." };

  const isAuthor = record.createdByUserId === user.id;
  if (access.role !== "admin" && access.role !== "user" && !isAuthor) {
    return { success: false, error: "You cannot delete this record." };
  }

  await HealthRecord.deleteOne({ _id: id });
  revalidatePath(`/dashboard/pets/${String(record.petId)}`);
  return { success: true };
}
