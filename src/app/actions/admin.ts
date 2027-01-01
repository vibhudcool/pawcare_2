"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { COLLECTIONS, repo } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import {
  createSupportTicket,
  revokeUserSessions,
  setUserRole,
  setUserSuspended,
  updateTicket,
  upsertAchievement,
  upsertAnnouncement,
  upsertQuestion,
  writeAudit,
} from "@/services/admin.service";
import { updateSettings } from "@/services/settings.service";
import {
  adminAchievementSchema,
  adminAnnouncementSchema,
  adminQuestionSchema,
  adminSettingsSchema,
  adminTicketSchema,
  adminUserActionSchema,
} from "@/validations/admin";
import type { ActionResult } from "@/types";

export async function applyUserAction(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(adminUserActionSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const { userId, action, reason } = parsed.data;
    if (userId === admin.id && action !== "revoke-sessions") {
      return fail("You cannot change your own account status from the admin portal.");
    }
    switch (action) {
      case "suspend":
        await setUserSuspended(admin.id, userId, true, reason);
        break;
      case "reactivate":
        await setUserSuspended(admin.id, userId, false);
        break;
      case "revoke-sessions":
        await revokeUserSessions(admin.id, userId);
        break;
      case "promote":
        await setUserRole(admin.id, userId, "admin");
        break;
      case "demote":
        await setUserRole(admin.id, userId, "user");
        break;
    }
    revalidatePath("/admin/users");
    return ok(undefined, "Account updated");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveAchievementDefinition(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(adminAchievementSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await upsertAchievement(admin.id, {
      code: parsed.data.code,
      name: parsed.data.name,
      description: parsed.data.description,
      category: parsed.data.category,
      icon: parsed.data.icon,
      rarity: parsed.data.rarity,
      conditionType: parsed.data.conditionType,
      threshold: parsed.data.threshold,
      message: parsed.data.message ?? null,
      enabled: parsed.data.enabled,
      sortOrder: parsed.data.sortOrder ?? 100,
      isMilestone: parsed.data.isMilestone ?? false,
    });
    revalidatePath("/admin/achievements");
    revalidatePath("/achievements");
    return ok(undefined, "Achievement saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveQuestion(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(adminQuestionSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await upsertQuestion(admin.id, parsed.data);
    revalidatePath("/admin/questions");
    revalidatePath("/daily-question");
    return ok(undefined, "Question saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveAnnouncement(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(adminAnnouncementSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await upsertAnnouncement(admin.id, {
      ...(parsed.data.id ? { _id: parsed.data.id } : {}),
      title: parsed.data.title,
      body: parsed.data.body,
      level: parsed.data.level,
      active: parsed.data.active,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
    });
    revalidatePath("/admin/announcements");
    revalidatePath("/dashboard");
    return ok(undefined, "Announcement saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function savePlatformSettings(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(adminSettingsSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await updateSettings(parsed.data);
    await writeAudit(admin.id, "settings.update", "appSettings", "singleton", {
      maintenanceMode: parsed.data.maintenanceMode,
    });
    revalidatePath("/admin/settings");
    revalidatePath("/dashboard");
    return ok(undefined, "Platform settings saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function resolveTicket(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(adminTicketSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await updateTicket(admin.id, parsed.data.ticketId, parsed.data.status, parsed.data.adminNote);
    revalidatePath("/admin/support");
    return ok(undefined, "Ticket updated");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function createTicket(input: {
  subject: string;
  category: string;
  message: string;
}): Promise<ActionResult> {
  try {
    const { apiUser } = await import("@/lib/session");
    const user = await apiUser();
    if (!user) return fail("Please sign in again.");
    if (!input.subject?.trim() || !input.message?.trim()) return fail("Add a subject and a message.");
    await createSupportTicket({
      userId: user.id,
      subject: input.subject,
      category: input.category || "general",
      message: input.message,
    });
    return ok(undefined, "Support request sent. We'll reply by email.");
  } catch (error) {
    return fail(messageFor(error));
  }
}

/* ---------------------------------------------------------------- toggles */

export async function toggleQuestionActive(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(z.object({ id: z.string().min(1), active: z.boolean() }), input);
    if (!parsed.success) return fail(parsed.error);
    const question = await repo<import("@/types").DailyQuestion>(COLLECTIONS.dailyQuestion).findById(parsed.data.id);
    if (!question) return fail("That question no longer exists.");
    await upsertQuestion(admin.id, {
      id: parsed.data.id,
      question: question.question,
      category: question.category,
      active: parsed.data.active,
      scheduledDate: question.scheduledDate ?? null,
    });
    revalidatePath("/admin/questions");
    revalidatePath("/daily-question");
    return ok(undefined, parsed.data.active ? "Question activated" : "Question deactivated");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function toggleAnnouncementActive(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(z.object({ id: z.string().min(1), active: z.boolean() }), input);
    if (!parsed.success) return fail(parsed.error);
    const existing = await repo<import("@/types").Announcement>(COLLECTIONS.announcement).findById(parsed.data.id);
    if (!existing) return fail("That announcement no longer exists.");
    await upsertAnnouncement(admin.id, {
      _id: existing._id,
      title: existing.title,
      body: existing.body,
      level: existing.level,
      active: parsed.data.active,
      startsAt: existing.startsAt ?? null,
      endsAt: existing.endsAt ?? null,
    });
    revalidatePath("/admin/announcements");
    revalidatePath("/dashboard");
    return ok(undefined, parsed.data.active ? "Announcement published" : "Announcement unpublished");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function toggleAchievementEnabled(input: unknown): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = validate(z.object({ code: z.string().min(1), enabled: z.boolean() }), input);
    if (!parsed.success) return fail(parsed.error);
    const existing = await repo<import("@/types").Achievement>(COLLECTIONS.achievement).findOne({ code: parsed.data.code });
    if (!existing) return fail("That achievement no longer exists.");
    await upsertAchievement(admin.id, { ...existing, enabled: parsed.data.enabled });
    revalidatePath("/admin/achievements");
    revalidatePath("/achievements");
    return ok(undefined, parsed.data.enabled ? "Achievement enabled" : "Achievement disabled");
  } catch (error) {
    return fail(messageFor(error));
  }
}
