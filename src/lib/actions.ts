import type { z } from "zod";

import type { ActionResult } from "@/types";

export function ok<T>(data?: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/** Validates client input against the same schema the UI uses, server-side. */
export function validate<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown,
): { success: true; data: z.infer<T> } | { success: false; error: string; fieldErrors?: Record<string, string[]> } {
  const result = schema.safeParse(input);
  if (result.success) return { success: true, data: result.data };
  const flattened = result.error.flatten();
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(result.error.flatten().fieldErrors)) {
    const list = (messages ?? []) as string[];
    if (list.length > 0) fieldErrors[key] = list;
  }
  const firstMessage =
    Object.values(fieldErrors)[0]?.[0] ?? flattened.formErrors[1] ?? "Please double-check the highlighted fields.";
  return { success: false, error: firstMessage, fieldErrors };
}

export function messageFor(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string") return error;
  return fallback;
}

export const GENERIC_REQUEST_CONFIRMATION =
  "If that address belongs to a Between Us member, they have a private request waiting. Otherwise we've sent them an invitation to join.";
