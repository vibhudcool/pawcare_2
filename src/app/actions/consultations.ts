"use server";

import { revalidatePath } from "next/cache";
import { Appointment } from "@/models/appointment.model";
import { Doctor } from "@/models/doctor.model";
import { Pet } from "@/models/pet.model";
import { consultationRequestSchema } from "@/lib/validations/community";
import { requireUser } from "@/lib/session";
import { toAppointmentDTO } from "@/lib/mappers";
import { priceForService } from "@/lib/pricing";
import { VETERINARY_SERVICE, TIME_SLOTS } from "@/lib/constants";
import { notify } from "@/lib/notifications";
import type { AppointmentDTO, ActionResult } from "@/types";

/**
 * Ask a veterinarian for an online consultation. The request is stored as a
 * pending appointment in `video` mode, so the existing appointment workflow
 * (vet confirms / completes / cancels) and notifications keep working.
 */
export async function requestConsultation(
  input: unknown
): Promise<ActionResult<AppointmentDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = consultationRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid consultation request.",
    };
  }

  const [pet, doctor] = await Promise.all([
    Pet.findOne({ _id: parsed.data.petId, ownerId: user.id }),
    Doctor.findById(parsed.data.doctorId),
  ]);
  if (!pet) return { success: false, error: "Please select one of your pets." };
  if (!doctor) {
    return { success: false, error: "Please choose one of our veterinarians." };
  }

  // One open video consultation per pet at a time — prevents duplicates.
  const existing = await Appointment.findOne({
    petId: String(pet._id),
    ownerId: user.id,
    mode: "video",
    status: { $in: ["pending", "confirmed", "in_progress"] },
  });
  if (existing) {
    return {
      success: false,
      error: "This pet already has an open consultation request.",
    };
  }

  const appointment = await Appointment.create({
    ownerId: user.id,
    petId: String(pet._id),
    serviceName: VETERINARY_SERVICE.name,
    appointmentType: "veterinary",
    appointmentDate: parsed.data.preferredDate,
    timeSlot: parsed.data.preferredTime ?? TIME_SLOTS[0],
    doctorId: String(doctor._id),
    doctorName: doctor.name,
    mode: "video",
    slotId: "",
    reason: parsed.data.reason,
    notes: parsed.data.notes ?? "",
    amount: await priceForService(VETERINARY_SERVICE.name),
    paymentMethod: "cod",
    paymentStatus: "not_required",
    status: "pending",
  });

  await notify(user.id, {
    type: "status",
    title: "Consultation requested",
    message: `Your online consultation request for ${pet.name} with ${doctor.name} was received. We will confirm the slot shortly.`,
    appointmentId: String(appointment._id),
    doctorId: appointment.doctorId,
    doctorName: appointment.doctorName,
  });

  revalidatePath("/dashboard/consultations");
  return { success: true, data: toAppointmentDTO(appointment, pet.name) };
}

/** Cancel an open consultation request. */
export async function cancelConsultation(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const appointment = await Appointment.findOne({
    _id: id,
    ownerId: user.id,
    mode: "video",
  });
  if (!appointment) return { success: false, error: "Consultation not found." };
  if (appointment.status === "completed" || appointment.status === "cancelled") {
    return {
      success: false,
      error: "Only open consultations can be cancelled.",
    };
  }

  appointment.status = "cancelled";
  await appointment.save();
  revalidatePath("/dashboard/consultations");
  return { success: true };
}
