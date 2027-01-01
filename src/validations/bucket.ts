import { z } from "zod";

export const BUCKET_CATEGORIES = [
  "travel",
  "restaurants",
  "adventures",
  "movies",
  "future-goals",
  "experiences",
  "personal-dreams",
] as const;

export const bucketItemSchema = z.object({
  title: z.string().trim().min(1, "What do you want to do together?").max(140),
  description: z.string().trim().max(1000).optional(),
  category: z.enum(BUCKET_CATEGORIES),
  priority: z.enum(["low", "medium", "high"]),
  targetDate: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => (value ? new Date(value) : null)),
  photoUrl: z.string().optional(),
  itemId: z.string().optional(),
});

export const bucketCompleteSchema = z.object({
  itemId: z.string().min(1),
  completed: z.boolean(),
  photoUrl: z.string().optional(),
});
