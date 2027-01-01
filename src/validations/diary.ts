import { z } from "zod";

export const MOODS = [
  "happy",
  "excited",
  "loved",
  "calm",
  "sad",
  "stressed",
  "angry",
  "tired",
  "missing-you",
] as const;

export const moodSchema = z.enum(MOODS);

export const DIARY_VISIBILITIES = ["private", "shared"] as const;
export const diaryVisibilitySchema = z.enum(DIARY_VISIBILITIES);

const tags = z
  .union([z.array(z.string()), z.string()])
  .transform((value) => {
    const list = Array.isArray(value) ? value : (value ?? "").split(",");
    return [
      ...new Set(
        list
          .map((tag) => tag.trim().toLowerCase().replace(/^#/, ""))
          .filter((tag) => tag.length > 0 && tag.length <= 24)
          .slice(0, 8),
      ),
    ];
  })
  // Optional on the wire, always an array in the parsed result when provided.
  .optional();

export const attachmentSchema = z.object({
  kind: z.enum(["image", "video", "audio"]),
  url: z.string().min(1),
  publicId: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  duration: z.number().optional(),
  title: z.string().max(120).optional(),
  mimeType: z.string().optional(),
  size: z.number().optional(),
});

export const diaryEntrySchema = z.object({
  title: z.string().trim().min(1, "Give this page a title").max(140),
  content: z.string().min(1, "Write something you want to remember"),
  mood: moodSchema.nullable().optional(),
  tags,
  visibility: diaryVisibilitySchema,
  status: z.enum(["draft", "published"]),
  attachments: z.array(attachmentSchema).max(12).optional(),
  isFavorite: z.boolean().optional(),
  entryId: z.string().optional(),
});

export const draftSaveSchema = z.object({
  entryId: z.string().optional(),
  title: z.string().max(140).optional(),
  content: z.string().max(120_000).optional(),
  mood: moodSchema.nullable().optional(),
  visibility: diaryVisibilitySchema.optional(),
  tags,
  attachments: z.array(attachmentSchema).max(12).optional(),
});

export const reactionSchema = z.object({
  entryId: z.string().min(1),
  emoji: z
    .string()
    .min(1)
    .max(8)
    .refine((value) => ["❤️", "🥰", "😂", "😮", "🥺", "🔥", "👏", "🌻"].includes(value), "Unsupported reaction"),
});

export const commentSchema = z.object({
  entryId: z.string().min(1),
  body: z.string().trim().min(1, "Write a comment").max(2000),
});

export type DiaryEntryInput = z.infer<typeof diaryEntrySchema>;
export type DraftSaveInput = z.infer<typeof draftSaveSchema>;
