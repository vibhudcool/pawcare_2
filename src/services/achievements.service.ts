import { ACHIEVEMENT_CATALOG } from "@/lib/achievement-catalog";
import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { relationshipDuration, todayKey } from "@/lib/dates";
import { computeStreakFromDays, isPerfectMonth } from "@/lib/streak";
import { createAchievementCelebration } from "@/services/celebrations.service";
import { notify } from "@/services/notifications.service";
import { getStreakDoc, getCoupleStreakDoc, writingDays } from "@/services/streak.service";
import { getUserById, getProfile } from "@/services/profiles.service";
import type {
  Achievement,
  AffectionEvent,
  BucketListItem,
  CoupleRoom,
  DiaryEntry,
  LoveLetter,
  Memory,
  MoodEntry,
  QuestionAnswer,
  UserAchievement,
} from "@/types";

const achievements = () => repo<Achievement>(COLLECTIONS.achievement);
const unlocks = () => repo<UserAchievement>(COLLECTIONS.userAchievement);

export async function ensureAchievementCatalog(): Promise<void> {
  const existing = await achievements().count({});
  if (existing > 0) return;
  for (const seed of ACHIEVEMENT_CATALOG) {
    const exists = await achievements().findOne({ code: seed.code });
    if (exists) continue;
    try {
      await achievements().insert({
        _id: crypto.randomUUID(),
        ...seed,
        enabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Achievement);
    } catch (error) {
      if (!(error instanceof DuplicateRecordError)) throw error;
    }
  }
}

export async function listDefinitions(): Promise<Achievement[]> {
  await ensureAchievementCatalog();
  return achievements().find({}, { sort: { sortOrder: 1, name: 1 } });
}

export async function listUnlocked(userId: string): Promise<UserAchievement[]> {
  return unlocks().find({ userId }, { sort: { unlockedAt: -1 } });
}

export type Metrics = {
  diaryCount: number;
  streakCurrent: number;
  streakLongest: number;
  memoryCount: number;
  letterCount: number;
  questionCount: number;
  bucketCompleted: number;
  coupleStreak: number;
  perfectMonth: boolean;
  daysTogether: number;
  anniversaryReached: boolean;
  moodCount: number;
  affectionCount: number;
};

export async function collectMetrics(input: {
  userId: string;
  room: CoupleRoom | null;
  timezone: string;
}): Promise<Metrics> {
  const diaryRepo = repo<DiaryEntry>(COLLECTIONS.diaryEntry);
  const memoryRepo = repo<Memory>(COLLECTIONS.memory);
  const letterRepo = repo<LoveLetter>(COLLECTIONS.loveLetter);
  const answerRepo = repo<QuestionAnswer>(COLLECTIONS.questionAnswer);
  const bucketRepo = repo<BucketListItem>(COLLECTIONS.bucketListItem);
  const moodRepo = repo<MoodEntry>(COLLECTIONS.moodEntry);
  const affectionRepo = repo<AffectionEvent>(COLLECTIONS.affectionEvent);

  const [diaryCount, streakDoc, coupleDoc, days] = await Promise.all([
    diaryRepo.count({ authorId: input.userId, status: "published" }),
    getStreakDoc(input.userId),
    input.room ? getCoupleStreakDoc(input.room._id) : Promise.resolve(null),
    writingDays(input.userId),
  ]);

  const [memoryCount, letterCount, questionCount, bucketCompleted, moodCount, affectionCount] = await Promise.all([
    memoryRepo.count({ createdBy: input.userId }),
    letterRepo.count({ fromUserId: input.userId }),
    answerRepo.count({ userId: input.userId }),
    bucketRepo.count({ roomId: input.room?._id ?? "none", completed: true }),
    moodRepo.count({ userId: input.userId }),
    affectionRepo.count({ fromUserId: input.userId }),
  ]);

  const start = input.room?.relationshipStartDate ?? (await getProfile(input.userId))?.relationshipStartDate ?? null;
  const daysTogether = start ? relationshipDuration(start).totalDays : 0;
  const anniversaryReached = start
    ? (() => {
        const startDate = new Date(start);
        const now = new Date();
        const monthDay = `${startDate.getMonth() + 1}-${startDate.getDate()}`;
        const todayMonthDay = `${now.getMonth() + 1}-${now.getDate()}`;
        return now.getFullYear() > startDate.getFullYear() && todayMonthDay >= monthDay;
      })()
    : false;

  const months = new Set(days.map((day) => day.slice(0, 7)));
  const perfectMonth = [...months].some((month) => isPerfectMonth(days, month));

  const computed = computeStreakFromDays(days);

  return {
    diaryCount,
    streakCurrent: streakDoc?.current ?? computed.current,
    streakLongest: streakDoc?.longest ?? computed.longest,
    memoryCount,
    letterCount,
    questionCount,
    bucketCompleted,
    coupleStreak: coupleDoc?.current ?? 0,
    perfectMonth,
    daysTogether,
    anniversaryReached,
    moodCount,
    affectionCount,
  };
}

export function metricValueFor(metric: keyof Metrics, metrics: Metrics): number {
  const value = metrics[metric];
  return typeof value === "boolean" ? (value ? 1 : 0) : Number(value ?? 0);
}

const METRIC_BY_CONDITION: Record<Achievement["conditionType"], keyof Metrics> = {
  "diary-count": "diaryCount",
  "streak-current": "streakCurrent",
  "streak-longest": "streakLongest",
  "memory-count": "memoryCount",
  "letter-count": "letterCount",
  "question-count": "questionCount",
  "bucket-completed": "bucketCompleted",
  "couple-streak": "coupleStreak",
  "perfect-month": "perfectMonth",
  "days-together": "daysTogether",
  anniversary: "anniversaryReached",
  "mood-count": "moodCount",
  "affection-count": "affectionCount",
};

export function achievementProgress(achievement: Achievement, metrics: Metrics): number {
  const metric = METRIC_BY_CONDITION[achievement.conditionType];
  const value = metricValueFor(metric, metrics);
  if (achievement.threshold <= 0) return value > 0 ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((value / achievement.threshold) * 100)));
}

/**
 * Awards every achievement whose condition is met. Idempotent: the unique
 * (userId, code) index makes a second award impossible, and each unlock
 * produces exactly one celebration + one notification.
 */
export async function evaluateAchievements(input: {
  userId: string;
  room: CoupleRoom | null;
  timezone: string;
}): Promise<UserAchievement[]> {
  const definitions = await listDefinitions();
  const enabled = definitions.filter((definition) => definition.enabled);
  if (enabled.length === 0) return [];

  const metrics = await collectMetrics(input);
  const owned = new Set((await listUnlocked(input.userId)).map((unlock) => unlock.code));
  const user = await getUserById(input.userId);
  const unlocked: UserAchievement[] = [];

  for (const definition of enabled) {
    if (owned.has(definition.code)) continue;
    const metric = METRIC_BY_CONDITION[definition.conditionType];
    const value = metricValueFor(metric, metrics);
    if (value < definition.threshold) continue;

    try {
      const record = await unlocks().insert({
        _id: crypto.randomUUID(),
        userId: input.userId,
        code: definition.code,
        roomId: input.room?._id ?? null,
        unlockedAt: new Date(),
        progress: 100,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as UserAchievement);
      unlocked.push(record);
      await createAchievementCelebration({
        userId: input.userId,
        code: definition.code,
        title: definition.name,
        message: definition.message ?? definition.description,
        icon: definition.icon,
        rarity: definition.rarity,
      });
      if (user) {
        await notify({
          userId: input.userId,
          type: "achievement-unlocked",
          title: `Achievement unlocked: ${definition.name}`,
          body: definition.description,
          href: "/achievements",
          email: { to: user.email, subject: `You unlocked ${definition.name}` },
        });
      }
    } catch (error) {
      if (!(error instanceof DuplicateRecordError)) throw error;
    }
  }

  return unlocked;
}

export type AchievementWithState = Achievement & {
  unlocked: boolean;
  unlockedAt: Date | null;
  progress: number;
};

export async function achievementGallery(input: { userId: string; room: CoupleRoom | null; timezone: string }) {
  const [definitions, owned, metrics] = await Promise.all([
    listDefinitions(),
    listUnlocked(input.userId),
    collectMetrics(input),
  ]);
  const ownedMap = new Map(owned.map((unlock) => [unlock.code, unlock]));
  const items: AchievementWithState[] = definitions.map((definition) => {
    const unlock = ownedMap.get(definition.code);
    return {
      ...definition,
      unlocked: Boolean(unlock),
      unlockedAt: unlock?.unlockedAt ?? null,
      progress: unlock ? 100 : achievementProgress(definition, metrics),
    };
  });
  return {
    items,
    metrics,
    unlockedCount: items.filter((item) => item.unlocked).length,
    totalCount: items.length,
  };
}

/** Unlocked achievements of a partner, respecting field-level privacy. */
export async function partnerAchievements(userId: string, limit = 6) {
  const [definitions, owned] = await Promise.all([
    listDefinitions(),
    unlocks().find({ userId }, { sort: { unlockedAt: -1 }, limit }),
  ]);
  const byCode = new Map(definitions.map((definition) => [definition.code, definition]));
  return owned
    .map((unlock) => ({ unlock, definition: byCode.get(unlock.code) }))
    .filter((row): row is { unlock: UserAchievement; definition: Achievement } => Boolean(row.definition));
}

export function achievementOfTodayTimezone(timezone: string) {
  return todayKey(timezone);
}
