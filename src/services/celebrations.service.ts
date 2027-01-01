import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { milestoneCopy } from "@/lib/achievement-catalog";
import type { CelebrationEvent, Rarity } from "@/types";

const celebrations = () => repo<CelebrationEvent>(COLLECTIONS.celebrationEvent);

function eventKey(type: CelebrationEvent["type"], key: string) {
  return `${type}:${key}`;
}

/**
 * Celebrations are persisted, so a refresh (or a second device) never replays
 * the same confetti. The unique (userId, celebrationKey) index enforces it.
 */
export async function createStreakCelebration(input: { userId: string; milestone: number }) {
  const copy = milestoneCopy(input.milestone);
  const celebrationKey = eventKey("streak-milestone", `streak-${input.milestone}`);
  try {
    return await celebrations().insert({
      _id: crypto.randomUUID(),
      userId: input.userId,
      type: "streak-milestone",
      celebrationKey,
      title: copy.title,
      message: copy.message,
      badgeIcon: copy.icon,
      rarity: input.milestone >= 150 ? "legendary" : input.milestone >= 60 ? "epic" : "rare",
      milestone: input.milestone,
      seenAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as CelebrationEvent);
  } catch (error) {
    if (error instanceof DuplicateRecordError) return null;
    throw error;
  }
}

export async function createAchievementCelebration(input: {
  userId: string;
  code: string;
  title: string;
  message: string;
  icon?: string;
  rarity?: Rarity;
}) {
  const celebrationKey = eventKey("achievement", input.code);
  try {
    return await celebrations().insert({
      _id: crypto.randomUUID(),
      userId: input.userId,
      type: "achievement",
      celebrationKey,
      title: input.title,
      message: input.message,
      badgeIcon: input.icon,
      rarity: input.rarity ?? "common",
      seenAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as CelebrationEvent);
  } catch (error) {
    if (error instanceof DuplicateRecordError) return null;
    throw error;
  }
}

export async function pendingCelebration(userId: string): Promise<CelebrationEvent | null> {
  return celebrations().findOne({ userId, seenAt: null }, { sort: { createdAt: 1 } });
}

export async function markCelebrationSeen(userId: string, celebrationKey: string) {
  const updated = await celebrations().updateOne(
    { userId, celebrationKey, seenAt: null },
    { $set: { seenAt: new Date(), updatedAt: new Date() } },
  );
  return Boolean(updated);
}

export async function listCelebrations(userId: string, limit = 20) {
  return celebrations().find({ userId }, { sort: { createdAt: -1 }, limit });
}
