import { z } from "zod";

export const adminUserActionSchema = z.object({
  userId: z.string().min(1),
  action: z.enum(["suspend", "reactivate", "revoke-sessions", "promote", "demote"]),
  reason: z.string().trim().max(300).optional(),
});

export const adminAchievementSchema = z.object({
  id: z.string().optional(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(280),
  category: z.enum(["streak", "diary", "relationship", "memory", "letters", "questions", "bucket-list", "consistency"]),
  icon: z.string().trim().min(1).max(40),
  rarity: z.enum(["common", "rare", "epic", "legendary"]),
  conditionType: z.enum([
    "diary-count",
    "streak-current",
    "streak-longest",
    "memory-count",
    "letter-count",
    "question-count",
    "bucket-completed",
    "couple-streak",
    "perfect-month",
    "days-together",
    "anniversary",
    "mood-count",
    "affection-count",
  ]),
  threshold: z.number().int().min(1).max(100_000),
  message: z.string().trim().max(300).optional(),
  enabled: z.boolean(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isMilestone: z.boolean().optional(),
});

export const adminQuestionSchema = z.object({
  id: z.string().optional(),
  question: z.string().trim().min(8, "A little longer, please").max(240),
  category: z.string().trim().min(2).max(40),
  active: z.boolean(),
  scheduledDate: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => (value ? new Date(value) : null)),
});

export const adminAnnouncementSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(3).max(1000),
  level: z.enum(["info", "success", "warning"]),
  active: z.boolean(),
  startsAt: z.union([z.string(), z.null()]).optional().transform((v) => (v ? new Date(v) : null)),
  endsAt: z.union([z.string(), z.null()]).optional().transform((v) => (v ? new Date(v) : null)),
});

export const adminSettingsSchema = z.object({
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.string().trim().max(300),
  registrationsOpen: z.boolean(),
  announcementBanner: z.string().trim().max(200).nullable().optional(),
  features: z.record(z.string(), z.boolean()).optional(),
});

export const adminTicketSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(["open", "in-progress", "resolved"]),
  adminNote: z.string().trim().max(600).optional(),
});
