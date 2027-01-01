"use server";

import { fail, messageFor, ok } from "@/lib/actions";
import { requireUser } from "@/lib/session";
import { markCelebrationSeen } from "@/services/celebrations.service";
import type { ActionResult } from "@/types";

export async function acknowledgeCelebration(celebrationKey: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const updated = await markCelebrationSeen(user.id, celebrationKey);
    return ok(undefined, updated ? undefined : "Already seen");
  } catch (error) {
    return fail(messageFor(error));
  }
}
