"use server";

import { revalidatePath } from "next/cache";
import { Measurement } from "@/models/measurement.model";
import { measurementSchema } from "@/lib/validations/health";
import { requireOwnedPet } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { toMeasurementDTO } from "@/lib/mappers";
import type { ActionResult, MeasurementDTO } from "@/types";

/** Record a weight / height reading. */
export async function createMeasurement(
  input: unknown
): Promise<ActionResult<MeasurementDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = measurementSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid measurement.",
    };
  }

  const pet = await requireOwnedPet(parsed.data.petId);
  if (!pet) return { success: false, error: "Please select one of your pets." };

  const measurement = await Measurement.create({ ...parsed.data, ownerId: user.id });
  revalidatePath(`/dashboard/pets/${parsed.data.petId}`);
  return { success: true, data: toMeasurementDTO(measurement) };
}

/** Update a reading. */
export async function updateMeasurement(
  id: string,
  input: unknown
): Promise<ActionResult<MeasurementDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = measurementSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid measurement.",
    };
  }

  const existing = await Measurement.findOne({ _id: id, ownerId: user.id });
  if (!existing) return { success: false, error: "Measurement not found." };

  existing.set({ ...parsed.data });
  await existing.save();
  revalidatePath(`/dashboard/pets/${String(existing.petId)}`);
  return { success: true, data: toMeasurementDTO(existing) };
}

/** Delete a reading. */
export async function deleteMeasurement(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const result = await Measurement.deleteOne({ _id: id, ownerId: user.id });
  if (!result.deletedCount) {
    return { success: false, error: "Measurement not found." };
  }
  revalidatePath("/dashboard/pets");
  return { success: true };
}
