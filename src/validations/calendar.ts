import { z } from "zod";

export const specialEventSchema = z.object({
  title: z.string().trim().min(1, "Name this date").max(120),
  description: z.string().trim().max(600).optional(),
  date: z
    .union([z.string(), z.date()])
    .transform((value) => (value instanceof Date ? value : new Date(value)))
    .refine((value) => !Number.isNaN(value.getTime()), "Pick a valid date"),
  type: z.enum(["birthday", "anniversary", "milestone", "date", "trip", "custom"]),
  recurring: z.enum(["none", "yearly"]),
  reminderDays: z.array(z.number().int().min(0).max(365)).max(4).optional(),
});

export const mediaUploadIntentSchema = z.object({
  kind: z.enum(["image", "video", "audio"]),
  mimeType: z.string().min(3).max(120),
  size: z.number().int().positive().max(25 * 1024 * 1024),
  context: z.enum(["diary", "memory", "letter", "voice", "avatar"]),
});
