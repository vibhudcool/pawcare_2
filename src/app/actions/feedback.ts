"use server";

import { revalidatePath } from "next/cache";
import { Feedback } from "@/models/feedback.model";
import { Appointment } from "@/models/appointment.model";
import { requireUser } from "@/lib/session";
import { feedbackSchema } from "@/lib/validations/feedback";
import { toFeedbackDTO } from "@/lib/mappers";
import type { ActionResult, FeedbackDTO } from "@/types";

/**
 * Leave feedback for a finished visit. Only the owner of a completed
 * appointment can do this, and only once per appointment.
 */
export async function createFeedback(
  input: unknown
): Promise<ActionResult<FeedbackDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid feedback.",
    };
  }

  try {
    const appointment = await Appointment.findOne({
      _id: parsed.data.appointmentId,
      ownerId: user.id,
    });
    if (!appointment) {
      return { success: false, error: "Appointment not found." };
    }
    if (appointment.status !== "completed") {
      return {
        success: false,
        error: "You can leave feedback once the visit is completed.",
      };
    }

    const existing = await Feedback.findOne({
      appointmentId: appointment._id,
      ownerId: user.id,
    });
    if (existing) {
      return { success: false, error: "You have already reviewed this visit." };
    }

    const feedback = await Feedback.create({
      ownerId: user.id,
      ownerName: user.name ?? "",
      appointmentId: String(appointment._id),
      doctorId: appointment.doctorId ?? "",
      doctorName: appointment.doctorName ?? "",
      rating: parsed.data.rating,
      message: parsed.data.message,
    });

    revalidatePath("/dashboard/appointments");
    revalidatePath("/vet");
    revalidatePath("/admin");
    return { success: true, data: toFeedbackDTO(feedback) };
  } catch {
    return { success: false, error: "Could not save your feedback." };
  }
}
