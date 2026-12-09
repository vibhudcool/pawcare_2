"use server";

import { revalidatePath } from "next/cache";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Doctor } from "@/models/doctor.model";
import { appointmentSchema } from "@/lib/validations/appointment";
import { requireUser } from "@/lib/session";
import { toAppointmentDTO } from "@/lib/mappers";
import { bookSlot, removeSlot } from "@/lib/slots";
import { priceForService } from "@/lib/pricing";
import type { ActionResult, AppointmentDTO } from "@/types";

export async function createAppointment(
  input: unknown
): Promise<ActionResult<AppointmentDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = appointmentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid appointment details.",
    };
  }

  // Make sure the selected pet belongs to the signed-in user.
  const pet = await Pet.findOne({ _id: parsed.data.petId, ownerId: user.id });
  if (!pet) return { success: false, error: "Please select one of your pets." };

  // Veterinary visits must name an existing doctor and one of their free
  // slots — everything is read back from the database, never trusted from
  // the client.
  let doctorId = "";
  let doctorName = "";
  let slotId = "";
  let mode: "video" | "in_clinic" = "in_clinic";
  if (parsed.data.appointmentType === "veterinary") {
    const doctor = parsed.data.doctorId
      ? await Doctor.findById(parsed.data.doctorId)
      : null;
    if (!doctor) {
      return { success: false, error: "Please choose one of our veterinarians." };
    }
    const slot = parsed.data.slotId
      ? doctor.slots.find((item) => String(item._id) === parsed.data.slotId)
      : null;
    if (!slot || slot.isBooked) {
      return {
        success: false,
        error: "That slot is no longer free — please pick another one.",
      };
    }
    doctorId = String(doctor._id);
    doctorName = doctor.name;
    slotId = String(slot._id);
    mode = slot.mode;
  }

  // Never allow the same pet to hold two open appointments at the same time.
  const duplicate = await Appointment.exists({
    petId: parsed.data.petId,
    appointmentDate: parsed.data.appointmentDate,
    timeSlot: parsed.data.timeSlot,
    status: { $in: ["pending", "confirmed", "in_progress"] },
  });
  if (duplicate) {
    return {
      success: false,
      error: "This pet already has an appointment at that date and time.",
    };
  }

  const amount = await priceForService(parsed.data.serviceName);
  const paymentStatus =
    parsed.data.paymentMethod === "razorpay" ? "pending" : "not_required";

  try {
    const appointment = await Appointment.create({
      petId: parsed.data.petId,
      serviceName: parsed.data.serviceName,
      appointmentType: parsed.data.appointmentType,
      appointmentDate: parsed.data.appointmentDate,
      timeSlot: parsed.data.timeSlot,
      notes: parsed.data.notes ?? "",
      doctorId,
      doctorName,
      slotId,
      mode,
      amount,
      paymentMethod: parsed.data.paymentMethod,
      paymentStatus,
      ownerId: user.id,
      status: "pending",
    });

    if (doctorId && slotId) {
      await bookSlot(doctorId, slotId);
    }

    revalidatePath("/dashboard/appointments");
    return {
      success: true,
      data: toAppointmentDTO(appointment, pet.name),
    };
  } catch {
    return { success: false, error: "Could not book the appointment. Please try again." };
  }
}

/**
 * Move an existing appointment to a new date / time (and, for vet visits, a new
 * free slot). The old slot is released first so it can be booked again.
 */
export async function rescheduleAppointment(
  id: string,
  input: unknown
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = appointmentSchema
    .pick({
      appointmentDate: true,
      timeSlot: true,
      doctorId: true,
      slotId: true,
    })
    .safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid new slot.",
    };
  }

  const appointment = await Appointment.findOne({ _id: id, ownerId: user.id });
  if (!appointment) return { success: false, error: "Appointment not found." };
  if (
    appointment.status === "completed" ||
    appointment.status === "cancelled"
  ) {
    return {
      success: false,
      error: "Completed or cancelled appointments can't be rescheduled.",
    };
  }

  const duplicate = await Appointment.exists({
    _id: { $ne: id },
    petId: appointment.petId,
    appointmentDate: parsed.data.appointmentDate,
    timeSlot: parsed.data.timeSlot,
    status: { $in: ["pending", "confirmed", "in_progress"] },
  });
  if (duplicate) {
    return {
      success: false,
      error: "This pet already has an appointment at that date and time.",
    };
  }

  // Release the old doctor slot before taking a new one.
  if (appointment.doctorId && appointment.slotId) {
    await removeSlot(appointment.doctorId, appointment.slotId);
  }

  let slotId = "";
  if (appointment.appointmentType === "veterinary" && parsed.data.doctorId) {
    const doctor = await Doctor.findById(parsed.data.doctorId);
    const slot = doctor?.slots.find(
      (item) => String(item._id) === parsed.data.slotId
    );
    if (!doctor || !slot || slot.isBooked) {
      // Put the old slot back — the move failed.
      if (appointment.doctorId && appointment.slotId) {
        await bookSlot(appointment.doctorId, appointment.slotId);
      }
      return {
        success: false,
        error: "That slot is no longer free — please pick another one.",
      };
    }
    slotId = String(slot._id);
    await bookSlot(String(doctor._id), slotId);
    appointment.doctorId = String(doctor._id);
    appointment.doctorName = doctor.name;
    appointment.mode = slot.mode;
  }

  appointment.rescheduledFrom = `${appointment.appointmentDate} ${appointment.timeSlot}`;
  appointment.appointmentDate = parsed.data.appointmentDate;
  appointment.timeSlot = parsed.data.timeSlot;
  appointment.slotId = slotId;
  await appointment.save();

  revalidatePath("/dashboard/appointments");
  return { success: true };
}

export async function cancelAppointment(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  try {
    const appointment = await Appointment.findOne({ _id: id, ownerId: user.id });
    if (!appointment) return { success: false, error: "Appointment not found." };

    if (appointment.status === "completed" || appointment.status === "cancelled") {
      return {
        success: false,
        error: "Only pending or confirmed appointments can be cancelled.",
      };
    }

    appointment.status = "cancelled";
    await appointment.save();
    revalidatePath("/dashboard/appointments");
    return { success: true };
  } catch {
    return { success: false, error: "Could not cancel the appointment. Please try again." };
  }
}
