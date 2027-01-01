import { z } from "zod";

import { attachmentSchema, moodSchema } from "@/validations/diary";

export const MEMORY_CATEGORIES = [
  "first-meeting",
  "first-date",
  "travel",
  "birthday",
  "anniversary",
  "surprise",
  "special-moment",
  "everyday",
] as const;

export const memorySchema = z.object({
  title: z.string().trim().min(1, "Give this memory a title").max(140),
  description: z.string().trim().max(4000).optional(),
  date: z
    .union([z.string(), z.date()])
    .transform((value) => (value instanceof Date ? value : new Date(value)))
    .refine((value) => !Number.isNaN(value.getTime()), "Pick a valid date"),
  location: z.string().trim().max(120).optional(),
  mood: moodSchema.nullable().optional(),
  category: z.enum(MEMORY_CATEGORIES),
  isFavorite: z.boolean().optional(),
  media: z.array(attachmentSchema).max(12).optional(),
  albumId: z.string().nullable().optional(),
});

export const albumSchema = z.object({
  title: z.string().trim().min(1, "Name this album").max(80),
  description: z.string().trim().max(400).optional(),
  coverUrl: z.string().optional(),
});

export type MemoryInput = z.infer<typeof memorySchema>;
