"use server";

import { revalidatePath } from "next/cache";
import { LostFound } from "@/models/lost-found.model";
import { lostFoundSchema } from "@/lib/validations/community";
import { requireUser } from "@/lib/session";
import { isAdminEmail } from "@/lib/roles";
import { toLostFoundDTO } from "@/lib/mappers";
import type { ActionResult, LostFoundDTO } from "@/types";

/** Publish a missing / found pet report. */
export async function createLostFound(
  input: unknown
): Promise<ActionResult<LostFoundDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = lostFoundSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid report details.",
    };
  }

  const report = await LostFound.create({
    ...parsed.data,
    reporterId: user.id,
    reporterName: user.name ?? "Anonymous",
  });
  revalidatePath("/lost-found");
  revalidatePath("/dashboard/lost-found");
  return { success: true, data: toLostFoundDTO(report) };
}

/** Edit a report — its author or the admin. */
export async function updateLostFound(
  id: string,
  input: unknown
): Promise<ActionResult<LostFoundDTO>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const parsed = lostFoundSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid report details.",
    };
  }

  const existing = await LostFound.findById(id);
  if (!existing) return { success: false, error: "Report not found." };
  if (existing.reporterId !== user.id && !isAdminEmail(user.email)) {
    return { success: false, error: "You cannot edit this report." };
  }

  existing.set({ ...parsed.data });
  await existing.save();
  revalidatePath("/lost-found");
  revalidatePath("/dashboard/lost-found");
  return { success: true, data: toLostFoundDTO(existing) };
}

/** Mark a report as resolved (or reopen it). */
export async function setLostFoundStatus(
  id: string,
  status: "missing" | "found" | "resolved"
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const report = await LostFound.findById(id);
  if (!report) return { success: false, error: "Report not found." };
  if (report.reporterId !== user.id && !isAdminEmail(user.email)) {
    return { success: false, error: "You cannot change this report." };
  }

  report.status = status;
  report.resolvedAt = status === "resolved" ? new Date() : null;
  await report.save();
  revalidatePath("/lost-found");
  revalidatePath("/dashboard/lost-found");
  return { success: true };
}

/** Delete a report — its author or the admin. */
export async function deleteLostFound(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const report = await LostFound.findOne({ _id: id });
  if (!report) return { success: false, error: "Report not found." };
  if (report.reporterId !== user.id && !isAdminEmail(user.email)) {
    return { success: false, error: "You cannot delete this report." };
  }

  await LostFound.deleteOne({ _id: id });
  revalidatePath("/lost-found");
  revalidatePath("/dashboard/lost-found");
  return { success: true };
}
