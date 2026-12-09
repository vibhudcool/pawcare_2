"use server";

import { revalidatePath } from "next/cache";
import { Appointment, type AppointmentStatus } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { requireVetUser } from "@/lib/roles";
import {
  notify,
  ratingRequestNotification,
  statusNotification,
} from "@/lib/notifications";
import { formatDate } from "@/lib/format";
import { appointmentStatusEmailHtml } from "@/lib/emails";
import { userEmailName } from "@/lib/mailer";
import type { ActionResult } from "@/types";

/**
 * The doctor moves their own appointments forward
 * (pending → confirmed → completed, or cancelled).
 */
export async function setVetAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<ActionResult> {
  const vet = await requireVetUser();
  if (!vet) return { success: false, error: "Only a veterinarian can do this." };
  if (!vet.doctor) return { success: false, error: "No doctor profile found." };

  try {
    const appointment = await Appointment.findOne({
      _id: id,
      doctorId: String(vet.doctor._id),
    });
    if (!appointment) {
      return { success: false, error: "Appointment not found." };
    }

    if (
      appointment.status === "completed" ||
      appointment.status === "cancelled"
    ) {
      return {
        success: false,
        error: "Completed or cancelled appointments can't be changed.",
      };
    }

    appointment.status = status;
    await appointment.save();

    const pet = await Pet.findById(appointment.petId);
    const { title, message } = statusNotification({
      status,
      serviceName: appointment.serviceName,
      petName: pet?.name ?? "your pet",
      date: formatDate(appointment.appointmentDate),
      timeSlot: appointment.timeSlot,
      doctorName: vet.doctor.name,
      actor: vet.doctor.name,
    });
    const owner = await userEmailName(appointment.ownerId);
    await notify(appointment.ownerId, {
      type: "status",
      title,
      message,
      appointmentId: String(appointment._id),
      doctorId: appointment.doctorId,
      doctorName: appointment.doctorName,
      email: {
        subject: title,
        html: appointmentStatusEmailHtml(
          owner?.name ?? "",
          title,
          message,
          "/dashboard/appointments"
        ),
      },
    });

    if (status === "completed" && appointment.doctorId) {
      const rating = ratingRequestNotification({
        doctorName: vet.doctor.name,
        serviceName: appointment.serviceName,
        petName: pet?.name ?? "your pet",
      });
      await notify(appointment.ownerId, {
        type: "rating_request",
        title: rating.title,
        message: rating.message,
        appointmentId: String(appointment._id),
        doctorId: appointment.doctorId,
        doctorName: appointment.doctorName,
      });
    }

    revalidatePath("/vet/appointments");
    revalidatePath("/vet");
    return { success: true };
  } catch {
    return { success: false, error: "Could not update the appointment." };
  }
}
