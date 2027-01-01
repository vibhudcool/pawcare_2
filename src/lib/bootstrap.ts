import "@/models";

import { connectToDatabase, ensureDatabaseIndexes } from "@/lib/db";
import { ensureAchievementCatalog } from "@/services/achievements.service";
import { ensureQuestionLibrary } from "@/services/questions.service";
import { getSettings } from "@/services/settings.service";

let bootstrapPromise: Promise<void> | null = null;

/**
 * One-time runtime bootstrap: connect to MongoDB (when configured), create the
 * declared indexes, and seed the curated catalogues. Guarded by a module-level
 * promise so concurrent requests share a single initialization.
 */
export async function bootstrap(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      await connectToDatabase();
      await ensureDatabaseIndexes();
      await ensureAchievementCatalog();
      await ensureQuestionLibrary();
      await getSettings();
    })().catch((error) => {
      bootstrapPromise = null;
      throw error;
    });
  }
  return bootstrapPromise;
}
