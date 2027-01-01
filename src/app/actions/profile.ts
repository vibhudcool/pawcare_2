"use server";

import { revalidatePath } from "next/cache";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { COLLECTIONS, repo } from "@/lib/db";
import { ensureProfile, updateProfile } from "@/services/profiles.service";
import { requireUser } from "@/lib/session";
import {
  accountDeleteSchema,
  featuredAchievementSchema,
  notificationPreferenceSchema,
  onboardingPersonalSchema,
  onboardingRelationshipSchema,
  privacySchema,
  profileUpdateSchema,
} from "@/validations/profile";
import { updatePreferences } from "@/services/notifications.service";
import type { AccountDeletionRequest, ActionResult, UserAchievement } from "@/types";

export async function saveOnboardingPersonal(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(onboardingPersonalSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

    await ensureProfile(user);
    await updateProfile(user.id, {
      fullName: parsed.data.fullName,
      nickname: parsed.data.nickname,
      dateOfBirth: parsed.data.dateOfBirth,
      timezone: parsed.data.timezone,
      avatarUrl: parsed.data.avatarUrl,
      bio: parsed.data.bio,
      onboardingStep: Math.max(1, 1),
    });
    revalidatePath("/onboarding");
    return ok(undefined, "Saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveOnboardingRelationship(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(onboardingRelationshipSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await updateProfile(user.id, {
      partnerFullName: parsed.data.partnerFullName,
      partnerEmail: parsed.data.partnerEmail,
      partnerDateOfBirth: parsed.data.partnerDateOfBirth,
      relationshipStartDate: parsed.data.relationshipStartDate,
      anniversaryDate: parsed.data.anniversaryDate,
      relationshipNickname: parsed.data.relationshipNickname,
      onboardingStep: 2,
    });
    revalidatePath("/onboarding");
    return ok(undefined, "Saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function finishOnboarding(): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await updateProfile(user.id, { onboardingComplete: true, onboardingStep: 3 });
    revalidatePath("/dashboard");
    return ok(undefined, "Welcome to Between Us");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveProfile(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(profileUpdateSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await ensureProfile(user);
    await updateProfile(user.id, parsed.data);
    revalidatePath("/profile");
    revalidatePath("/settings");
    return ok(undefined, "Profile updated");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function savePrivacy(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(privacySchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await ensureProfile(user);
    await updateProfile(user.id, { privacy: parsed.data });
    revalidatePath("/settings");
    revalidatePath("/profile");
    return ok(undefined, "Privacy updated");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function saveNotificationPreferences(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(notificationPreferenceSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    await updatePreferences(user.id, parsed.data);
    revalidatePath("/settings");
    return ok(undefined, "Notification preferences saved");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function setFeaturedAchievement(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(featuredAchievementSchema, input);
    if (!parsed.success) return fail(parsed.error);
    if (parsed.data.code) {
      const owned = await repo<UserAchievement>(COLLECTIONS.userAchievement).findOne({
        userId: user.id,
        code: parsed.data.code,
      });
      if (!owned) return fail("You can only feature an achievement you have earned.");
    }
    await updateProfile(user.id, { featuredAchievement: parsed.data.code });
    revalidatePath("/achievements");
    revalidatePath("/profile");
    return ok(undefined, parsed.data.code ? "Featured achievement updated" : "Featured achievement cleared");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function requestAccountDeletion(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = validate(accountDeleteSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const requests = repo<AccountDeletionRequest>(COLLECTIONS.accountDeletionRequest);
    const existing = await requests.findOne({ userId: user.id, status: "pending" });
    if (!existing) {
      await requests.insert({
        _id: crypto.randomUUID(),
        userId: user.id,
        email: user.email,
        reason: parsed.data.reason ?? null,
        status: "pending",
        processedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as AccountDeletionRequest);
    }
    revalidatePath("/settings");
    return ok(undefined, "Deletion requested. Our team will process it and contact you before removing anything.");
  } catch (error) {
    return fail(messageFor(error));
  }
}
