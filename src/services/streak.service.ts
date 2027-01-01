import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { shiftDayKey, toDayKey, todayKey } from "@/lib/dates";
import { applyWritingDay, computeStreakFromDays, effectiveStreak, type StreakState } from "@/lib/streak";
import type { CoupleStreak, DailyActivity, DiaryEntry, Streak } from "@/types";

const activities = () => repo<DailyActivity>(COLLECTIONS.dailyActivity);
const streaks = () => repo<Streak>(COLLECTIONS.streak);
const coupleStreaks = () => repo<CoupleStreak>(COLLECTIONS.coupleStreak);
const entries = () => repo<DiaryEntry>(COLLECTIONS.diaryEntry);

export const EMPTY_STREAK: StreakState = { current: 0, longest: 0, lastDayKey: null };

export async function getStreakDoc(userId: string): Promise<Streak | null> {
  return streaks().findOne({ userId });
}

export async function getCoupleStreakDoc(roomId: string): Promise<CoupleStreak | null> {
  return coupleStreaks().findOne({ roomId });
}

export type PublishResult = {
  dayKey: string;
  dayCounted: boolean;
  streak: { current: number; longest: number };
  coupleStreak: { current: number; longest: number } | null;
  milestone: number | null;
};

/**
 * Records the trusted server timestamp of a published entry.
 *
 * Idempotency: the unique (userId, dayKey) index on DailyActivity makes the
 * "first entry of the day" transition happen exactly once, no matter how many
 * entries are published, how many tabs are open, or how often the request is
 * retried. Client-supplied dates are never used here.
 */
export async function recordPublishedEntry(input: {
  userId: string;
  roomId: string;
  timezone: string;
  publishedAt?: Date;
}): Promise<PublishResult> {
  const publishedAt = input.publishedAt ?? new Date();
  const dayKey = toDayKey(publishedAt, input.timezone);

  let dayCounted = false;
  const existing = await activities().findOne({ userId: input.userId, dayKey });
  if (existing) {
    await activities().updateOne({ _id: existing._id }, { $inc: { entryCount: 1 }, $set: { updatedAt: new Date() } });
  } else {
    try {
      await activities().insert({
        _id: crypto.randomUUID(),
        userId: input.userId,
        roomId: input.roomId,
        dayKey,
        entryCount: 1,
        firstPublishedAt: publishedAt,
        timezone: input.timezone,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as DailyActivity);
      dayCounted = true;
    } catch (error) {
      if (!(error instanceof DuplicateRecordError)) throw error;
      await activities().updateOne({ userId: input.userId, dayKey }, { $inc: { entryCount: 1 } });
    }
  }

  const currentDoc = await getStreakDoc(input.userId);
  const state: StreakState = currentDoc
    ? { current: currentDoc.current, longest: currentDoc.longest, lastDayKey: currentDoc.lastDayKey ?? null }
    : EMPTY_STREAK;

  let milestone: number | null = null;
  let nextState = state;
  if (dayCounted) {
    const update = applyWritingDay(state, dayKey);
    nextState = { current: update.current, longest: update.longest, lastDayKey: update.lastDayKey };
    milestone = update.milestone;
  }

  if (currentDoc) {
    await streaks().updateOne(
      { _id: currentDoc._id },
      {
        $set: {
          current: nextState.current,
          longest: nextState.longest,
          lastDayKey: nextState.lastDayKey,
          roomId: input.roomId,
          updatedAt: new Date(),
        },
        $inc: {
          totalPublished: 1,
          ...(dayCounted ? { totalWritingDays: 1 } : {}),
        },
      },
    );
  } else {
    await streaks().insert({
      _id: crypto.randomUUID(),
      userId: input.userId,
      roomId: input.roomId,
      current: nextState.current,
      longest: nextState.longest,
      lastDayKey: nextState.lastDayKey,
      totalWritingDays: dayCounted ? 1 : 0,
      totalPublished: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Streak);
  }

  const coupleState = await advanceCoupleStreak({ roomId: input.roomId, dayKey, userId: input.userId });

  return {
    dayKey,
    dayCounted,
    streak: { current: nextState.current, longest: nextState.longest },
    coupleStreak: coupleState,
    milestone,
  };
}

/** Couple streak: both partners must have published on the same room-timezone
 * day. Guarded by `lastBothDayKey` so it can only advance once per day. */
async function advanceCoupleStreak(input: { roomId: string; dayKey: string; userId: string }) {
  const partnerActivities = await activities().find({
    roomId: input.roomId,
    dayKey: input.dayKey,
    userId: { $ne: input.userId },
  });
  if (partnerActivities.length === 0) {
    const doc = await getCoupleStreakDoc(input.roomId);
    return doc ? { current: effectiveCoupleStreak(doc, input.dayKey), longest: doc.longest } : null;
  }

  const doc = await getCoupleStreakDoc(input.roomId);
  if (!doc) {
    try {
      const created = await coupleStreaks().insert({
        _id: crypto.randomUUID(),
        roomId: input.roomId,
        current: 1,
        longest: 1,
        lastBothDayKey: input.dayKey,
        totalSharedDays: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as CoupleStreak);
      return { current: created.current, longest: created.longest };
    } catch (error) {
      if (error instanceof DuplicateRecordError) {
        const concurrent = await getCoupleStreakDoc(input.roomId);
        if (concurrent) return { current: concurrent.current, longest: concurrent.longest };
      }
      throw error;
    }
  }
  if (doc.lastBothDayKey === input.dayKey) {
    return { current: doc.current, longest: doc.longest };
  }

  const update = applyWritingDay(
    { current: doc.current, longest: doc.longest, lastDayKey: doc.lastBothDayKey ?? null },
    input.dayKey,
  );
  await coupleStreaks().updateOne(
    { _id: doc._id },
    {
      $set: {
        current: update.current,
        longest: update.longest,
        lastBothDayKey: input.dayKey,
        updatedAt: new Date(),
      },
      $inc: { totalSharedDays: 1 },
    },
  );
  return { current: update.current, longest: update.longest };
}

function effectiveCoupleStreak(doc: CoupleStreak, today: string): number {
  if (!doc.lastBothDayKey) return 0;
  const gap = Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${doc.lastBothDayKey}T00:00:00Z`)) / 86_400_000,
  );
  return gap === 0 || gap === 1 ? doc.current : 0;
}

export type StreakSummary = {
  current: number;
  longest: number;
  lastDayKey: string | null;
  totalWritingDays: number;
  totalPublished: number;
  wroteToday: boolean;
};

export async function getStreakSummary(userId: string, timezone: string): Promise<StreakSummary> {
  const doc = await getStreakDoc(userId);
  const today = todayKey(timezone);
  if (!doc) {
    return { current: 0, longest: 0, lastDayKey: null, totalWritingDays: 0, totalPublished: 0, wroteToday: false };
  }
  return {
    current: effectiveStreak({ current: doc.current, longest: doc.longest, lastDayKey: doc.lastDayKey ?? null }, today),
    longest: doc.longest,
    lastDayKey: doc.lastDayKey ?? null,
    totalWritingDays: doc.totalWritingDays,
    totalPublished: doc.totalPublished,
    wroteToday: doc.lastDayKey === today,
  };
}

export async function getCoupleStreakSummary(roomId: string, timezone: string) {
  const doc = await getCoupleStreakDoc(roomId);
  const today = todayKey(timezone);
  if (!doc) return { current: 0, longest: 0, totalSharedDays: 0, activeToday: false };
  return {
    current: effectiveCoupleStreak(doc, today),
    longest: doc.longest,
    totalSharedDays: doc.totalSharedDays,
    activeToday: doc.lastBothDayKey === today,
  };
}

export async function writingDays(userId: string, options: { from?: string; to?: string } = {}): Promise<string[]> {
  const filter: Record<string, unknown> = { userId };
  if (options.from || options.to) {
    filter.dayKey = {
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lte: options.to } : {}),
    };
  }
  const days = (await activities().distinct("dayKey", filter)) as string[];
  return days.sort();
}

export async function roomWritingDays(roomId: string, sinceDayKey: string): Promise<Record<string, string[]>> {
  const rows = await activities().find({ roomId, dayKey: { $gte: sinceDayKey } });
  const result: Record<string, string[]> = {};
  for (const row of rows) {
    result[row.dayKey] = [...(result[row.dayKey] ?? []), row.userId];
  }
  return result;
}

export async function getActivityForDay(userId: string, dayKey: string) {
  return activities().findOne({ userId, dayKey });
}

/** Rebuilds a member's streak from their published entries. Used by tooling
 * after data repairs; the live path never needs it. */
export async function recalculateStreak(userId: string, timezone: string): Promise<StreakSummary> {
  const published = await entries().find({ authorId: userId, status: "published" }, { projection: { publishedAt: 1 } });
  const dayKeys = published
    .map((entry) => (entry.publishedAt ? toDayKey(entry.publishedAt, timezone) : null))
    .filter((key): key is string => Boolean(key));
  const computed = computeStreakFromDays(dayKeys);
  const doc = await getStreakDoc(userId);
  const payload = {
    current: computed.current,
    longest: computed.longest,
    lastDayKey: computed.lastDayKey,
    totalWritingDays: computed.totalDays,
    totalPublished: published.length,
    updatedAt: new Date(),
  };
  if (doc) await streaks().updateOne({ _id: doc._id }, { $set: payload });
  else
    await streaks().insert({
      _id: crypto.randomUUID(),
      userId,
      ...payload,
      roomId: null,
      createdAt: new Date(),
    } as Streak);
  return getStreakSummary(userId, timezone);
}

/** Monthly consistency: writing days / elapsed days in the month. */
export function monthlyConsistency(days: Iterable<string>, monthKey: string, today = todayKey()): number {
  const unique = new Set([...days].filter((key) => key.startsWith(monthKey)));
  const lastDay = today.startsWith(monthKey) ? Number(today.slice(8, 10)) : Number(shiftDayKey(`${monthKey}-01`, 32).slice(8, 10));
  const elapsed = Math.max(1, today.startsWith(monthKey) ? lastDay : daysIn(monthKey));
  return Math.min(100, Math.round((unique.size / elapsed) * 100));
}

function daysIn(monthKey: string): number {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
