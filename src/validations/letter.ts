import { z } from "zod";

import { attachmentSchema } from "@/validations/diary";

export const OPEN_WHEN_CATEGORIES = [
  "miss-me",
  "feel-sad",
  "cannot-sleep",
  "feel-stressed",
  "need-motivation",
  "after-argument",
  "need-a-smile",
  "proud-of-you",
  "custom",
] as const;

export const loveLetterSchema = z.object({
  title: z.string().trim().min(1, "Give your letter a title").max(140),
  content: z.string().trim().min(1, "Write the words you want to leave").max(20_000),
  unlockAt: z
    .union([z.string(), z.date()])
    .transform((value) => (value instanceof Date ? value : new Date(value)))
    .refine((value) => !Number.isNaN(value.getTime()), "Choose when this letter unlocks")
    .refine((value) => value.getTime() > Date.now() - 60_000, "The unlock date must be in the future"),
  attachments: z.array(attachmentSchema).max(6).optional(),
  template: z.string().max(60).optional(),
});

export const openWhenSchema = z.object({
  title: z.string().trim().min(1, "Give this letter a title").max(140),
  content: z.string().trim().min(1, "Write the words they will need").max(20_000),
  openWhenCategory: z.string().trim().min(1).max(40),
  attachments: z.array(attachmentSchema).max(6).optional(),
});

export const letterOpenSchema = z.object({ letterId: z.string().min(1) });
