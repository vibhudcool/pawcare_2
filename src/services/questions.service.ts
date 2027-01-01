import { COLLECTIONS, repo } from "@/lib/db";
import { todayKey } from "@/lib/dates";
import { evaluateAchievements } from "@/services/achievements.service";
import { notify } from "@/services/notifications.service";
import type { CoupleRoom, DailyQuestion, QuestionAnswer } from "@/types";

const questions = () => repo<DailyQuestion>(COLLECTIONS.dailyQuestion);
const answers = () => repo<QuestionAnswer>(COLLECTIONS.questionAnswer);

export const QUESTION_SEED: Array<{ question: string; category: string }> = [
  { question: "What made you smile today?", category: "gratitude" },
  { question: "What is your favourite memory of us?", category: "memories" },
  { question: "What is one thing you love about your partner?", category: "appreciation" },
  { question: "Where would you like to travel together?", category: "dreams" },
  { question: "What is something you want us to achieve this year?", category: "goals" },
  { question: "What small thing did your partner do lately that you noticed?", category: "appreciation" },
  { question: "Which song reminds you of us, and why?", category: "memories" },
  { question: "What does a perfect ordinary day with me look like?", category: "dreams" },
  { question: "What is something you are proud of that you never say out loud?", category: "growth" },
  { question: "If we could relive one day together, which one would you choose?", category: "memories" },
  { question: "What do you need more of from me lately?", category: "growth" },
  { question: "What is a tiny habit of mine you would miss?", category: "appreciation" },
  { question: "What are you most looking forward to this month?", category: "dreams" },
  { question: "How do you like to be comforted when you are upset?", category: "care" },
  { question: "What is one thing we should forgive ourselves for?", category: "growth" },
  { question: "What is a meal that tastes like home to you?", category: "everyday" },
  { question: "What would you want written on our bookmark?", category: "memories" },
  { question: "When did you last feel truly seen by me?", category: "appreciation" },
  { question: "What adventure should we be braver about?", category: "dreams" },
  { question: "What is something small we can do tomorrow to make the day softer?", category: "care" },
  { question: "What is a fear you would like to hand to me for a while?", category: "care" },
  { question: "Which of our inside jokes still makes you laugh?", category: "everyday" },
  { question: "What does 'us' mean to you today?", category: "reflection" },
  { question: "What part of your day would you replay in slow motion?", category: "everyday" },
  { question: "How have we changed each other for the better?", category: "growth" },
  { question: "What is one promise you want to renew?", category: "reflection" },
  { question: "What is the kindest thing someone has done for you recently?", category: "gratitude" },
  { question: "What would you like more photographs of?", category: "memories" },
  { question: "If we wrote a book about us, what would this chapter be called?", category: "reflection" },
  { question: "What is something we should stop apologising for?", category: "growth" },
];

export async function ensureQuestionLibrary(): Promise<void> {
  const existing = await questions().count({});
  if (existing > 0) return;
  for (const seed of QUESTION_SEED) {
    if (await questions().findOne({ question: seed.question })) continue;
    await questions().insert({
      _id: crypto.randomUUID(),
      question: seed.question,
      category: seed.category,
      active: true,
      scheduledDate: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DailyQuestion);
  }
}

/** Deterministic rotation: the same question for both partners on a given day,
 * stable across restarts, and never repeated within the active library window. */
export async function questionForDay(dayKey: string): Promise<DailyQuestion | null> {
  await ensureQuestionLibrary();
  const scheduled = await questions().findOne({ scheduledDate: dayKey, active: true });
  if (scheduled) return scheduled;

  const library = await questions().find({ active: true, scheduledDate: null }, { sort: { createdAt: 1 } });
  if (library.length === 0) {
    const fallback = await questions().find({ active: true }, { sort: { createdAt: 1 } });
    if (fallback.length === 0) return null;
    const index = hashDay(dayKey) % fallback.length;
    return fallback[index];
  }
  return library[hashDay(dayKey) % library.length];
}

function hashDay(dayKey: string): number {
  let hash = 0;
  for (const char of dayKey) hash = (hash * 31 + char.charCodeAt(0)) % 100_000;
  return hash;
}

export type DailyQuestionState = {
  question: DailyQuestion;
  myAnswer: QuestionAnswer | null;
  partnerAnswer: QuestionAnswer | null;
  revealed: boolean;
  dayKey: string;
};

export async function todayQuestionState(room: CoupleRoom, userId: string, timezone: string): Promise<DailyQuestionState | null> {
  const dayKey = todayKey(timezone);
  const question = await questionForDay(dayKey);
  if (!question) return null;
  const partnerId = room.members.find((member) => member !== userId) ?? "";
  const [myAnswer, partnerAnswer] = await Promise.all([
    answers().findOne({ questionId: question._id, userId, dayKey }),
    partnerId ? answers().findOne({ questionId: question._id, userId: partnerId, dayKey }) : Promise.resolve(null),
  ]);
  return {
    question,
    myAnswer,
    partnerAnswer,
    // Both answers are revealed only once both partners have submitted.
    revealed: Boolean(myAnswer && partnerAnswer),
    dayKey,
  };
}

export async function submitAnswer(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  questionId: string;
  answer: string;
}) {
  const dayKey = todayKey(input.timezone);
  const question = await questions().findById(input.questionId);
  if (!question || !question.active) return { status: "error" as const, error: "This question is not available." };

  const existing = await answers().findOne({ questionId: question._id, userId: input.userId, dayKey });
  if (existing) {
    await answers().updateOne(
      { _id: existing._id },
      { $set: { answer: input.answer.trim().slice(0, 2000), updatedAt: new Date() } },
    );
  } else {
    await answers().insert({
      _id: crypto.randomUUID(),
      questionId: question._id,
      roomId: input.room._id,
      userId: input.userId,
      dayKey,
      answer: input.answer.trim().slice(0, 2000),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as QuestionAnswer);
  }

  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (partnerId) {
    const partnerAnswer = await answers().findOne({ questionId: question._id, userId: partnerId, dayKey });
    await notify({
      userId: partnerId,
      type: "daily-question",
      title: partnerAnswer ? "Both answers are in" : "Your partner answered today's question",
      body: partnerAnswer
        ? "Reveal today's answers and read what they wrote."
        : "Answer today's question to unlock both answers.",
      href: "/daily-question",
      roomId: input.room._id,
      actorId: input.userId,
    });
  }

  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return { status: "ok" as const };
}

export async function answerHistory(room: CoupleRoom, userId: string, limit = 30) {
  const partnerId = room.members.find((member) => member !== userId) ?? "";
  const mine = await answers().find({ userId, roomId: room._id }, { sort: { dayKey: -1 }, limit });
  const theirs = partnerId
    ? await answers().find({ userId: partnerId, roomId: room._id }, { sort: { dayKey: -1 }, limit })
    : [];
  const questionIds = [...new Set([...mine, ...theirs].map((answer) => answer.questionId))];
  const definitions = await Promise.all(questionIds.map((id) => questions().findById(id)));
  const byId = new Map(definitions.filter((q): q is DailyQuestion => Boolean(q)).map((q) => [q._id, q]));

  const days = [...new Set([...mine, ...theirs].map((answer) => answer.dayKey))].sort().reverse().slice(0, limit);
  return days.map((dayKey) => ({
    dayKey,
    question: byId.get(mine.find((answer) => answer.dayKey === dayKey)?.questionId ?? "") ?? null,
    myAnswer: mine.find((answer) => answer.dayKey === dayKey) ?? null,
    partnerAnswer: theirs.find((answer) => answer.dayKey === dayKey) ?? null,
  }));
}

export async function questionStats(room: CoupleRoom, userId: string) {
  const [mine, partnerId] = [await answers().count({ userId, roomId: room._id }), room.members.find((m) => m !== userId)];
  const theirs = partnerId ? await answers().count({ userId: partnerId, roomId: room._id }) : 0;
  return { mine, partner: theirs, together: Math.min(mine, theirs) };
}
