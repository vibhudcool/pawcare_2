"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Feedback } from "@/models/feedback.model";
import { Vaccination } from "@/models/vaccination.model";
import { HealthRecord } from "@/models/health-record.model";
import { Measurement } from "@/models/measurement.model";
import { Reminder } from "@/models/reminder.model";
import { GroomingRecord } from "@/models/grooming-record.model";
import { requireAdminUser } from "@/lib/roles";
import { getDatabase } from "@/lib/db";
import {
  notify,
  ratingRequestNotification,
  statusNotification,
} from "@/lib/notifications";
import { formatDate } from "@/lib/format";
import { appointmentStatusEmailHtml } from "@/lib/emails";
import { userEmailName } from "@/lib/mailer";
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

/** Admin: remove a customer review. */
export async function deleteFeedback(id: string): Promise<ActionResult> {
  const admin = await requireAdminUser();
  if (!admin) return { success: false, error: "Only the admin can do this." };

  const result = await Feedback.deleteOne({ _id: id });
  if (!result.deletedCount) {
    return { success: false, error: "Review not found." };
  }
  revalidatePath("/admin/feedback");
  return { success: true };
}

/**
 * Admin: delete a user and everything they own. Used to clean up accounts;
 * there is no self-serve way to remove an account.
 */
export async function deleteUser(id: string): Promise<ActionResult> {
  const admin = await requireAdminUser();
  if (!admin) return { success: false, error: "Only the admin can do this." };
  if (admin.id === id) {
    return { success: false, error: "You cannot delete your own account." };
  }

  const petIds = (await Pet.find({ ownerId: id }).select("_id")).map((pet) =>
    String(pet._id)
  );

  await Promise.all([
    Pet.deleteMany({ ownerId: id }),
    Appointment.deleteMany({ ownerId: id }),
    Vaccination.deleteMany({ ownerId: id }),
    HealthRecord.deleteMany({ ownerId: id }),
    Measurement.deleteMany({ ownerId: id }),
    Reminder.deleteMany({ ownerId: id }),
    GroomingRecord.deleteMany({ ownerId: id }),
    Feedback.deleteMany({ ownerId: id }),
    Appointment.updateMany(
      { petId: { $in: petIds } },
      { $set: { ownerId: "" } }
    ),
  ]);

  const db = await getDatabase();
  let objectId: mongoose.Types.ObjectId | null = null;
  try {
    objectId = mongoose.Types.ObjectId.isValid(id)
      ? new mongoose.Types.ObjectId(id)
      : null;
  } catch {
    objectId = null;
  }
  await Promise.all([
    objectId
      ? db.collection("user").deleteOne({ _id: objectId })
      : db.collection("user").deleteMany({ email: id }),
    db.collection("session").deleteMany({ userId: id }),
    db.collection("account").deleteMany({ userId: id }),
  ]);

  revalidatePath("/admin/users");
  return { success: true };
}
