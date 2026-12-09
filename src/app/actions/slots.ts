"use server";

import { revalidatePath } from "next/cache";
import { requireVetUser } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { addSlot, listFreeSlots, removeSlot } from "@/lib/slots";
import { slotInputSchema } from "@/lib/validations/doctor";
import type { ActionResult, DoctorSlotGroup, SlotDTO } from "@/types";

async function requireOwnDoctor(): Promise<
  { ok: true; doctorId: string } | { ok: false; error: string }
> {
  const vet = await requireVetUser();
  if (!vet) return { ok: false, error: "You must be signed in as a veterinarian." };
  if (!vet.doctor) {
    return { ok: false, error: "Create your doctor profile first." };
  }
  return { ok: true, doctorId: String(vet.doctor._id) };
}

export async function createSlot(
  input: unknown
): Promise<ActionResult<SlotDTO>> {
  const own = await requireOwnDoctor();
  if (!own.ok) return { success: false, error: own.error };

  const parsed = slotInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid slot details.",
    };
  }

  try {
    const slot = await addSlot(own.doctorId, parsed.data);
    revalidatePath("/vet/slots");
    revalidatePath("/dashboard/appointments/new");
    return { success: true, data: slot };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add the slot.";
    return { success: false, error: message };
  }
}

export async function deleteSlot(slotId: string): Promise<ActionResult> {
  const own = await requireOwnDoctor();
  if (!own.ok) return { success: false, error: own.error };

  try {
    await removeSlot(own.doctorId, slotId);
    revalidatePath("/vet/slots");
    revalidatePath("/dashboard/appointments/new");
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the slot.";
    return { success: false, error: message };
  }
}

/**
 * Free slots for a doctor — used by the owner's reschedule dialog. Anyone
 * signed in may read them; booking still goes through the server-checked
 * create / reschedule actions.
 */
export async function listDoctorFreeSlots(
  doctorId: string
): Promise<ActionResult<DoctorSlotGroup[]>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  try {
    const groups = await listFreeSlots(doctorId);
    return { success: true, data: groups };
  } catch {
    return { success: false, error: "Could not load free slots." };
  }
}
