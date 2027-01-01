"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { fail, messageFor, ok, validate } from "@/lib/actions";
import { requireUser } from "@/lib/session";
import { createSupportTicket } from "@/services/admin.service";
import { exportAccountData } from "@/services/export.service";
import type { ActionResult } from "@/types";

const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Give your message a subject").max(140),
  category: z.enum(["account", "media", "partner", "billing", "bug", "other"]),
  message: z.string().trim().min(10, "Tell us a little more").max(4000),
});

/** Signed-in members can raise a support ticket with the team. */
export async function submitSupportTicket(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = validate(ticketSchema, input);
    if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
    const ticket = await createSupportTicket({
      userId: user.id,
      subject: parsed.data.subject,
      category: parsed.data.category,
      message: parsed.data.message,
    });
    revalidatePath("/support");
    return ok({ id: ticket._id }, "Message sent — we reply by email");
  } catch (error) {
    return fail(messageFor(error));
  }
}

/** Builds the member's own data export and reports what it contains. */
export async function requestDataExport(): Promise<ActionResult<{ generatedAt: string; counts: Record<string, number> }>> {
  try {
    const user = await requireUser();
    const data = await exportAccountData(user.id);
    revalidatePath("/settings");
    return ok(
      {
        generatedAt: data.exportedAt,
        counts: {
          diaryEntries: data.diaryEntries.length,
          memories: data.memories.length,
          lettersWritten: data.lettersWritten.length,
          lettersReceived: data.lettersReceived.length,
          moods: data.moods.length,
          comments: data.diaryComments.length,
        },
      },
      "Your export is ready — download it below",
    );
  } catch (error) {
    return fail(messageFor(error));
  }
}
