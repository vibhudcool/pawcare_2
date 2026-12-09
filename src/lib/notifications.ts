import { Notification, type NotificationDoc } from "@/models/notification.model";
import type { AppointmentStatus } from "@/models/appointment.model";
import type { NotificationDTO } from "@/types";
import { sendEmailToUserId } from "@/lib/mailer";

export type NotifyInput = {
  type: NotificationDoc["type"];
  title: string;
  message: string;
  appointmentId?: string;
  doctorId?: string;
  doctorName?: string;
  /**
   * When set, the same update is also emailed to the user (through Resend).
   * In-app + email are written together so the owner never gets two
   * notifications for one event.
   */
  email?: { subject: string; html: string };
};

/**
 * Create a single in-app notification for a user — and, when `email` is
 * supplied, the matching email. Never throws: alerts must not break the
 * action that triggered them.
 */
export async function notify(userId: string, input: NotifyInput): Promise<void> {
  if (!userId) return;
  try {
    await Notification.create({
      userId,
      type: input.type,
      title: input.title,
      message: input.message,
      appointmentId: input.appointmentId ?? "",
      doctorId: input.doctorId ?? "",
      doctorName: input.doctorName ?? "",
    });
    if (input.email) {
      await sendEmailToUserId(userId, input.email.subject, input.email.html);
    }
  } catch {
    // Notifications must never break the main action.
  }
}

export function toNotificationDTO(doc: NotificationDoc): NotificationDTO {
  return {
    id: String(doc._id),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    appointmentId: doc.appointmentId,
    doctorId: doc.doctorId,
    doctorName: doc.doctorName,
    isRead: doc.isRead,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

/** Status copy shared by the admin and vet portals. */
export function statusNotification(input: {
  status: AppointmentStatus;
  serviceName: string;
  petName: string;
  date: string;
  timeSlot: string;
  doctorName?: string;
  actor: string;
}): { title: string; message: string } {
  const schedule = `${input.date} at ${input.timeSlot}`;
  const who = input.actor;
  if (input.status === "confirmed") {
    return {
      title: "Appointment confirmed",
      message: `${who} confirmed your ${input.serviceName} for ${input.petName} on ${schedule}.`,
    };
  }
  if (input.status === "in_progress") {
    return {
      title: "Visit in progress",
      message: `${who} started your ${input.serviceName} for ${input.petName} on ${schedule}.`,
    };
  }
  if (input.status === "pending") {
    return {
      title: "Appointment update",
      message: `${who} updated your ${input.serviceName} for ${input.petName} on ${schedule}.`,
    };
  }
  if (input.status === "completed") {
    return {
      title: "Visit completed",
      message: `${who} marked your ${input.serviceName} for ${input.petName} on ${schedule} as completed.`,
    };
  }
  return {
    title: "Appointment cancelled",
    message: `${who} cancelled your ${input.serviceName} for ${input.petName} on ${schedule}.`,
  };
}

/** The "please rate your doctor" prompt. */
export function ratingRequestNotification(input: {
  doctorName: string;
  serviceName: string;
  petName: string;
}): { title: string; message: string } {
  return {
    title: "How was your visit?",
    message: `Please give rating to ${input.doctorName} and share your thoughts about the ${input.serviceName} for ${input.petName}.`,
  };
}
