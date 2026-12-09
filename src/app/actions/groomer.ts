"use server";

import { revalidatePath } from "next/cache";
import { Appointment } from "@/models/appointment.model";
import { Groomer } from "@/models/groomer.model";
import { Pet } from "@/models/pet.model";
import { groomerSchema } from "@/lib/validations/community";
import { requireUser } from "@/lib/session";
import {
  findGroomerByEmail,
  isAdminEmail,
  requireGroomerUser,
} from "@/lib/roles";
import { toGroomerDTO } from "@/lib/mappers";
import {
  notify,
  ratingRequestNotification,
} from "@/lib/notifications";
import { formatDate } from "@/lib/format";
import { appointmentStatusEmailHtml } from "@/lib/emails";
import { userEmailName } from "@/lib/mailer";
import type { AppointmentStatus } from "@/models/appointment.model";
import type { ActionResult, GroomerDTO } from "@/types";

/** Create or update the signed-in groomer's profile. */
export async function upsertGroomerProfile(
  input: unknown
): Promise<ActionResult<GroomerDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!(await requireGroomerUser())) {
    return { success: false, error: "Only a groomer can save this profile." };
  }

  const parsed = groomerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid groomer details.",
    };
  }

  const existing = await findGroomerByEmail(user.email);
  if (existing) {
    existing.set({ ...parsed.data, email: user.email });
    await existing.save();
    revalidatePath("/groomer");
    return { success: true, data: toGroomerDTO(existing) };
  }

  const groomer = await Groomer.create({ ...parsed.data, email: user.email });
  revalidatePath("/groomer");
  return { success: true, data: toGroomerDTO(groomer) };
}

/** Admin: create or update any groomer profile. */
export async function upsertGroomerByAdmin(
  id: string | null,
  input: unknown
): Promise<ActionResult<GroomerDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!isAdminEmail(user.email)) {
    return { success: false, error: "Only the admin can manage groomers." };
  }

  const parsed = groomerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid groomer details.",
    };
  }

  if (id) {
    const existing = await Groomer.findById(id);
    if (!existing) return { success: false, error: "Groomer not found." };
    existing.set(parsed.data);
    await existing.save();
    revalidatePath("/admin/groomers");
    return { success: true, data: toGroomerDTO(existing) };
  }

  const groomer = await Groomer.create(parsed.data);
  revalidatePath("/admin/groomers");
  return { success: true, data: toGroomerDTO(groomer) };
}

/** Admin: remove a groomer. */
export async function deleteGroomer(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!isAdminEmail(user.email)) {
    return { success: false, error: "Only the admin can manage groomers." };
  }
  const result = await Groomer.deleteOne({ _id: id });
  if (!result.deletedCount) return { success: false, error: "Groomer not found." };
  revalidatePath("/admin/groomers");
  return { success: true };
}

/** Admin: assign a groomer to a grooming appointment. */
export async function assignGroomer(
  appointmentId: string,
  groomerId: string
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };
  if (!isAdminEmail(user.email)) {
    return { success: false, error: "Only the admin can assign groomers." };
  }

  const [appointment, groomer] = await Promise.all([
    Appointment.findById(appointmentId),
    Groomer.findById(groomerId),
  ]);
  if (!appointment) return { success: false, error: "Appointment not found." };
  if (!groomer) return { success: false, error: "Groomer not found." };

  appointment.groomerId = String(groomer._id);
  appointment.groomerName = groomer.name;
  await appointment.save();
  revalidatePath("/admin/appointments");
  return { success: true };
}

/** The groomer updates the status of an appointment assigned to them. */
export async function setGroomerAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const groomer = await findGroomerByEmail(user.email);
  const isAdmin = isAdminEmail(user.email);
  if (!groomer && !isAdmin) {
    return { success: false, error: "Only a groomer can do this." };
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) return { success: false, error: "Appointment not found." };
  if (!isAdmin && appointment.groomerId !== String(groomer?._id)) {
    return {
      success: false,
      error: "This appointment is not assigned to you.",
    };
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
  const title = `Appointment ${status.replace("_", " ")}`;
  const message = `Your ${appointment.serviceName} for ${
    pet?.name ?? "your pet"
  } on ${formatDate(appointment.appointmentDate)} at ${
    appointment.timeSlot
  } is now ${status.replace("_", " ")}.`;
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

  if (status === "completed") {
    const rating = ratingRequestNotification({
      doctorName: appointment.groomerName || "your groomer",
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

  revalidatePath("/groomer/appointments");
  return { success: true };
}
