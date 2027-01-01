import { z } from "zod";

import { timezoneSchema } from "@/validations/profile";

export const sendRequestSchema = z.object({
  partnerEmail: z.email({ message: "Enter a valid email address" }).transform((value) => value.trim().toLowerCase()),
  partnerName: z.string().trim().max(80).optional(),
  message: z.string().trim().max(300).optional(),
});

export const invitationActionSchema = z.object({
  invitationId: z.string().trim().min(1),
});

export const disconnectSchema = z.object({
  confirmation: z.string().trim().min(1),
});

export const roomSettingsSchema = z.object({
  timezone: timezoneSchema.optional(),
  relationshipStartDate: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => (value ? new Date(value) : null)),
  anniversaryDate: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => (value ? new Date(value) : null)),
  relationshipNickname: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => (value?.trim() ? value.trim().slice(0, 60) : null)),
});

export type SendRequestInput = z.infer<typeof sendRequestSchema>;
