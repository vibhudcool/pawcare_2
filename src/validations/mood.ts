import { z } from "zod";

import { moodSchema } from "@/validations/diary";

export const moodEntrySchema = z.object({
  mood: moodSchema,
  note: z.string().trim().max(400).optional(),
  visibility: z.enum(["private", "shared"]),
});

export const affectionSchema = z.object({
  type: z.enum(["hug", "kiss", "love", "thinking", "missing", "good-morning", "good-night"]),
  message: z.string().trim().max(140).optional(),
});
