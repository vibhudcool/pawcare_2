import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import type { AppSettings } from "@/types";

const settings = () => repo<AppSettings>(COLLECTIONS.appSettings);
const KEY = "singleton";

const DEFAULTS = {
  maintenanceMode: false,
  maintenanceMessage: "Between Us is getting a little love. We'll be right back.",
  registrationsOpen: true,
  announcementBanner: null,
  features: {
    memories: true,
    letters: true,
    openWhen: true,
    bucketList: true,
    voiceMemories: true,
    rewind: true,
    affection: true,
  },
};

export async function getSettings(): Promise<AppSettings> {
  const existing = await settings().findOne({ key: KEY });
  if (existing) return existing;
  try {
    return await settings().insert({
      _id: crypto.randomUUID(),
      key: KEY,
      ...DEFAULTS,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as AppSettings);
  } catch (error) {
    if (error instanceof DuplicateRecordError) {
      const concurrent = await settings().findOne({ key: KEY });
      if (concurrent) return concurrent;
    }
    throw error;
  }
}

export async function updateSettings(patch: Partial<AppSettings>) {
  await getSettings();
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of ["maintenanceMode", "maintenanceMessage", "registrationsOpen", "announcementBanner", "features"] as const) {
    if (patch[key] !== undefined) $set[key] = patch[key];
  }
  return settings().updateOne({ key: KEY }, { $set });
}

export function featureEnabled(settings: AppSettings, feature: string): boolean {
  return settings.features?.[feature] !== false;
}
