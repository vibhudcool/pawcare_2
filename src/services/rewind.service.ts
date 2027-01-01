import { COLLECTIONS, repo } from "@/lib/db";
import { relationshipDuration, todayKey } from "@/lib/dates";
import { computeStreakFromDays } from "@/lib/streak";
import { mostFrequentMood } from "@/services/mood.service";
import { writingDays } from "@/services/streak.service";
import type {
  Achievement,
  BucketListItem,
  CoupleRoom,
  DiaryEntry,
  LoveLetter,
  Memory,
  MoodEntry,
  QuestionAnswer,
  UserAchievement,
  UserProfile,
} from "@/types";

export type RewindSlide = {
  id: string;
  eyebrow: string;
  headline: string;
  detail: string;
  value?: string;
};

export type Rewind = {
  year: number;
  slides: RewindSlide[];
  stats: {
    diaries: number;
    sharedDiaries: number;
    memories: number;
    letters: number;
    moods: number;
    questions: number;
    achievements: number;
    bucketCompleted: number;
    longestStreak: number;
    daysTogether: number;
    topMood: string | null;
  };
  favoriteMemories: Memory[];
  topEntries: Array<{ id: string; title: string; dayKey: string }>;
};

/**
 * Yearly recap. Only the viewer's own entries and entries they are already
 * allowed to see (shared) are included, so a partner's private writing can
 * never surface in someone else's rewind.
 */
export async function buildRewind(input: {
  room: CoupleRoom;
  userId: string;
  profile: UserProfile | null;
  year?: number;
}): Promise<Rewind> {
  const year = input.year ?? new Date().getUTCFullYear();
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));

  const [entries, memories, letters, moods, answers, achievements, bucket] = await Promise.all([
    repo<DiaryEntry>(COLLECTIONS.diaryEntry).find({
      roomId: input.room._id,
      status: "published",
      publishedAt: { $gte: from, $lt: to },
      $or: [{ authorId: input.userId }, { visibility: "shared" }],
    }),
    repo<Memory>(COLLECTIONS.memory).find({ roomId: input.room._id, date: { $gte: from, $lt: to } }),
    repo<LoveLetter>(COLLECTIONS.loveLetter).find({
      roomId: input.room._id,
      kind: "future",
      createdAt: { $gte: from, $lt: to },
      fromUserId: input.userId,
    }),
    repo<MoodEntry>(COLLECTIONS.moodEntry).find({
      roomId: input.room._id,
      visibility: "shared",
      createdAt: { $gte: from, $lt: to },
    }),
    repo<QuestionAnswer>(COLLECTIONS.questionAnswer).find({
      userId: input.userId,
      createdAt: { $gte: from, $lt: to },
    }),
    repo<UserAchievement>(COLLECTIONS.userAchievement).find({
      userId: input.userId,
      unlockedAt: { $gte: from, $lt: to },
    }),
    repo<BucketListItem>(COLLECTIONS.bucketListItem).find({
      roomId: input.room._id,
      completed: true,
      completedAt: { $gte: from, $lt: to },
    }),
  ]);

  const days = (await writingDays(input.userId, { from: `${year}-01-01`, to: `${year}-12-31` })).filter((day) =>
    day.startsWith(String(year)),
  );
  const streak = computeStreakFromDays(days);
  const topMood = mostFrequentMood(moods);
  const achievementDefinitions = await repo<Achievement>(COLLECTIONS.achievement).find({
    code: { $in: achievements.map((item) => item.code) },
  });

  const favoriteMemories = memories.filter((memory) => memory.isFavorite).slice(0, 6);
  const start = input.room.relationshipStartDate ?? input.profile?.relationshipStartDate ?? null;
  const daysTogether = start ? relationshipDuration(start).totalDays : 0;

  const slides: RewindSlide[] = [
    {
      id: "opening",
      eyebrow: `${year} rewind`,
      headline: `Your ${year}, written together`,
      detail: "Every page in here is a day you refused to let disappear.",
      value: String(entries.length),
    },
    {
      id: "diaries",
      eyebrow: "Pages written",
      headline: `${entries.length} ${entries.length === 1 ? "page" : "pages"} of your story`,
      detail: `${entries.filter((entry) => entry.visibility === "shared").length} of them were shared with your partner.`,
      value: String(entries.length),
    },
    {
      id: "streak",
      eyebrow: "Longest streak",
      headline: `${streak.longest} days without missing a page`,
      detail:
        streak.longest >= 30
          ? "That is more than a month of choosing your story over the scroll."
          : "Consistency is the quietest kind of romance.",
      value: `${streak.longest}`,
    },
    {
      id: "memories",
      eyebrow: "Memories kept",
      headline: `${memories.length} ${memories.length === 1 ? "memory" : "memories"} collected`,
      detail: `${favoriteMemories.length} of them you marked as favourites.`,
      value: String(memories.length),
    },
    {
      id: "mood",
      eyebrow: "How it felt",
      headline: topMood ? `Most often, you felt ${topMood.replace("-", " ")}` : "A year of unnamed feelings",
      detail: "Your shared moods, kept gently, never judged.",
      value: topMood ? topMood.replace("-", " ") : "—",
    },
    {
      id: "letters",
      eyebrow: "Letters through time",
      headline: `${letters.length} ${letters.length === 1 ? "letter" : "letters"} sent into the future`,
      detail: "Some of them are still sealed, waiting for the right morning.",
      value: String(letters.length),
    },
    {
      id: "questions",
      eyebrow: "Small discoveries",
      headline: `${answers.length} questions answered honestly`,
      detail: "Each one a tiny window you opened for each other.",
      value: String(answers.length),
    },
    {
      id: "achievements",
      eyebrow: "Badges earned",
      headline: `${achievements.length} ${achievements.length === 1 ? "achievement" : "achievements"} unlocked`,
      detail:
        achievementDefinitions
          .slice(0, 2)
          .map((definition) => definition.name)
          .join(" · ") || "The next one is always a page away.",
      value: String(achievements.length),
    },
    {
      id: "bucket",
      eyebrow: "Dreams ticked off",
      headline: `${bucket.length} bucket list ${bucket.length === 1 ? "dream" : "dreams"} came true`,
      detail: bucket.length ? "Proof that you do more than talk about the future." : "The list is still full of possibility.",
      value: String(bucket.length),
    },
    {
      id: "together",
      eyebrow: "Us",
      headline: `${daysTogether} days together`,
      detail: "Two hearts. One story. Endless memories.",
      value: String(daysTogether),
    },
  ];

  return {
    year,
    slides,
    stats: {
      diaries: entries.length,
      sharedDiaries: entries.filter((entry) => entry.visibility === "shared").length,
      memories: memories.length,
      letters: letters.length,
      moods: moods.length,
      questions: answers.length,
      achievements: achievements.length,
      bucketCompleted: bucket.length,
      longestStreak: streak.longest,
      daysTogether,
      topMood,
    },
    favoriteMemories,
    topEntries: entries
      .slice()
      .sort((a, b) => b.wordCount - a.wordCount)
      .slice(0, 3)
      .map((entry) => ({ id: entry._id, title: entry.title, dayKey: entry.dayKey })),
  };
}

export function availableYears(joinedYear: number): number[] {
  const current = Number(todayKey().slice(0, 4));
  return Array.from({ length: Math.max(1, current - joinedYear + 1) }, (_, index) => current - index);
}
