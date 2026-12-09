"use server";

import { revalidatePath } from "next/cache";
import { Notification } from "@/models/notification.model";
import { requireUser } from "@/lib/session";
import { toNotificationDTO } from "@/lib/notifications";
import type { ActionResult, NotificationDTO } from "@/types";

/**
 * Notifications for the signed-in user. When someone has never received one
 * (a brand-new account), a welcome note is created so the bell is not empty.
 */
export async function listNotifications(): Promise<
  ActionResult<NotificationDTO[]>
> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  try {
    let notifications = await Notification.find({ userId: user.id }).sort({
      createdAt: -1,
    });

    if (notifications.length === 0) {
      const welcome = await Notification.create({
        userId: user.id,
        type: "welcome",
        title: "Welcome to PawCare!",
        message:
          "Add your pet, book a grooming session or choose a vet — everything lives in your dashboard.",
      });
      notifications = [welcome];
    }

    return {
      success: true,
      data: notifications.map(toNotificationDTO),
    };
  } catch {
    return { success: false, error: "Could not load notifications." };
  }
}

export async function markNotificationRead(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  try {
    await Notification.updateOne({ _id: id, userId: user.id }, { isRead: true });
    revalidatePath("/dashboard");
    return { success: true };
  } catch {
    return { success: false, error: "Could not update the notification." };
  }
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  try {
    await Notification.updateMany({ userId: user.id }, { isRead: true });
    revalidatePath("/dashboard");
    return { success: true };
  } catch {
    return { success: false, error: "Could not update notifications." };
  }
}
