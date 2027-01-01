import { z } from "zod";

import { isValidTimeZone } from "@/lib/dates";

const optionalDate = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((value) => {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  });

const optionalText = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => {
      const trimmed = (value ?? "").trim();
      return trimmed.length ? trimmed.slice(0, max) : null;
    });

const url = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    const trimmed = (value ?? "").trim();
    if (!trimmed) return null;
    return /^https?:\/\//.test(trimmed) || trimmed.startsWith("/") ? trimmed : null;
  });

export const timezoneSchema = z
  .string()
  .min(1)
  .refine((value) => isValidTimeZone(value), "Choose a valid timezone");

export const onboardingPersonalSchema = z.object({
  fullName: z.string().trim().min(2, "Tell us your name").max(80),
  nickname: optionalText(40),
  dateOfBirth: optionalDate,
  timezone: timezoneSchema,
  avatarUrl: url,
  bio: optionalText(280),
});

export const onboardingRelationshipSchema = z.object({
  partnerFullName: optionalText(80),
  partnerEmail: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => {
      const trimmed = (value ?? "").trim().toLowerCase();
      return trimmed.length ? trimmed : null;
    })
    .refine((value) => value === null || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value), "Enter a valid email"),
  partnerDateOfBirth: optionalDate,
  relationshipStartDate: optionalDate,
  anniversaryDate: optionalDate,
  relationshipNickname: optionalText(60),
  partnerTimezone: optionalText(60),
});

export const privacySchema = z.object({
  showBirthday: z.boolean(),
  showRelationshipStart: z.boolean(),
  showStreaks: z.boolean(),
  showMoodHistory: z.boolean(),
  showAchievements: z.boolean(),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  nickname: optionalText(40),
  bio: optionalText(280),
  dateOfBirth: optionalDate,
  timezone: timezoneSchema,
  avatarUrl: url,
  coverUrl: url,
  privacy: privacySchema.optional(),
});

export const featuredAchievementSchema = z.object({
  code: z.string().trim().min(1).max(64).nullable(),
});

export const notificationPreferenceSchema = z.object({
  emailEnabled: z.boolean(),
  emailDiary: z.boolean(),
  emailLetters: z.boolean(),
  emailReminders: z.boolean(),
  emailAchievements: z.boolean(),
  pushEnabled: z.boolean(),
  inAppEnabled: z.boolean(),
});

export const accountDeleteSchema = z.object({
  confirmation: z.literal("DELETE", { message: 'Type DELETE to confirm' }),
  reason: optionalText(300),
});

export type OnboardingPersonalInput = z.infer<typeof onboardingPersonalSchema>;
export type OnboardingRelationshipInput = z.infer<typeof onboardingRelationshipSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
