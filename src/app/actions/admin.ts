"use server";

import { revalidatePath } from "next/cache";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { requireAdminUser } from "@/lib/roles";
import {
  notify,
  ratingRequestNotification,
  statusNotification,
} from "@/lib/notifications";
import { formatDate } from "@/lib/format";
import type { ActionResult } from "@/types";
import type { AppointmentStatus } from "@/models/appointment.model";

/**
 * Admin-only: move an appointment through its lifecycle
 * (pending → confirmed → completed, or cancelled).
 */
export async function setAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<ActionResult> {
  const admin = await requireAdminUser();
  if (!admin) return { success: false, error: "Only the admin can do this." };

  try {
    const appointment = await Appointment.findOne({ _id: id });
    if (!appointment) return { success: false, error: "Appointment not found." };

    if (appointment.status === "completed" || appointment.status === "cancelled") {
      return {
        success: false,
        error: "Completed or cancelled appointments can't be changed.",
      };
    }

    appointment.status = status;
    await appointment.save();

    // Tell the pet owner what happened.
    const pet = await Pet.findById(appointment.petId);
    const { title, message } = statusNotification({
      status,
      serviceName: appointment.serviceName,
      petName: pet?.name ?? "your pet",
      date: formatDate(appointment.appointmentDate),
      timeSlot: appointment.timeSlot,
      actor: "The PawCare team",
    });
    await notify(appointment.ownerId, {
      type: "status",
      title,
      message,
      appointmentId: String(appointment._id),
      doctorId: appointment.doctorId,
      doctorName: appointment.doctorName,
    });

    // A completed vet visit is a good moment to ask for a rating.
    if (status === "completed" && appointment.doctorId) {
      const rating = ratingRequestNotification({
        doctorName: appointment.doctorName || "your veterinarian",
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

    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { success: false, error: "Could not update the appointment." };
  }
}
