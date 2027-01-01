import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { shiftDayKey, todayKey } from "@/lib/dates";
import { evaluateAchievements } from "@/services/achievements.service";
import { notify } from "@/services/notifications.service";
import type { CoupleRoom, Mood, MoodEntry } from "@/types";
import type { moodEntrySchema } from "@/validations/mood";
import type { z } from "zod";

const moods = () => repo<MoodEntry>(COLLECTIONS.moodEntry);

export type MoodInput = z.infer<typeof moodEntrySchema>;

/** One mood per member per day (room timezone). Logging again the same day
 * updates the entry, so the weekly chart never double counts. */
export async function recordMood(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  payload: MoodInput;
}) {
  const dayKey = todayKey(input.timezone);
  const existing = await moods().findOne({ userId: input.userId, dayKey });
  if (existing) {
    const updated = await moods().updateOne(
      { _id: existing._id },
      {
        $set: {
          mood: input.payload.mood,
          note: input.payload.note ?? null,
          visibility: input.payload.visibility,
          updatedAt: new Date(),
        },
      },
    );
    if (input.payload.visibility === "shared") await announceMood(input, updated?.mood);
    return updated;
  }

  let created: MoodEntry | null = null;
  try {
    created = await moods().insert({
      _id: crypto.randomUUID(),
      roomId: input.room._id,
      userId: input.userId,
      dayKey,
      mood: input.payload.mood,
      note: input.payload.note ?? null,
      visibility: input.payload.visibility,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as MoodEntry);
  } catch (error) {
    if (error instanceof DuplicateRecordError) {
      created = await moods().updateOne(
        { userId: input.userId, dayKey },
        { $set: { mood: input.payload.mood, note: input.payload.note ?? null, visibility: input.payload.visibility } },
      );
    } else {
      throw error;
    }
  }

  if (input.payload.visibility === "shared") await announceMood(input, input.payload.mood);
  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return created;
}

async function announceMood(input: { room: CoupleRoom; userId: string; payload: MoodInput }, mood?: Mood) {
  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (!partnerId) return;
  await notify({
    userId: partnerId,
    type: "affection",
    title: "Your partner shared how they feel",
    body: "Open the mood tracker to see it and send something kind back.",
    href: "/mood",
    roomId: input.room._id,
    actorId: input.userId,
  });
  void mood;
}

export async function todayMood(userId: string, timezone: string) {
  return moods().findOne({ userId, dayKey: todayKey(timezone) });
}

export async function partnerLatestSharedMood(room: CoupleRoom, userId: string) {
  const partnerId = room.members.find((member) => member !== userId);
  if (!partnerId) return null;
  return moods().findOne({ userId: partnerId, visibility: "shared" }, { sort: { dayKey: -1 } });
}

export async function moodHistory(userId: string, days = 60) {
  const from = shiftDayKey(todayKey(), -(days - 1));
  return moods().find({ userId, dayKey: { $gte: from } }, { sort: { dayKey: 1 } });
}

export async function roomMoodHistory(room: CoupleRoom, days = 30) {
  const from = shiftDayKey(todayKey(), -(days - 1));
  const rows = await moods().find({ roomId: room._id, visibility: "shared", dayKey: { $gte: from } }, { sort: { dayKey: 1 } });
  return rows;
}

export type MoodChartPoint = { dayKey: string; label: string; value: number; mood?: Mood };

const MOOD_SCORE: Record<Mood, number> = {
  happy: 5,
  excited: 5,
  loved: 5,
  calm: 4,
  "missing-you": 3,
  tired: 2,
  stressed: 2,
  sad: 2,
  angry: 1,
};

export function moodScore(mood: Mood): number {
  return MOOD_SCORE[mood] ?? 3;
}

export function toChartSeries(entries: MoodEntry[], days: number): MoodChartPoint[] {
  const byDay = new Map(entries.map((entry) => [entry.dayKey, entry]));
  const today = todayKey();
  return Array.from({ length: days }, (_, index) => {
    const dayKey = shiftDayKey(today, -(days - 1 - index));
    const entry = byDay.get(dayKey);
    return {
      dayKey,
      label: dayKey.slice(8, 10),
      value: entry ? moodScore(entry.mood) : 0,
      mood: entry?.mood,
    };
  });
}

export function moodDistribution(entries: MoodEntry[]) {
  const counts = new Map<Mood, number>();
  for (const entry of entries) counts.set(entry.mood, (counts.get(entry.mood) ?? 0) + 1);
  return [...counts.entries()].map(([mood, count]) => ({ mood, count })).sort((a, b) => b.count - a.count);
}

export function mostFrequentMood(entries: MoodEntry[]): Mood | null {
  return moodDistribution(entries)[0]?.mood ?? null;
}
