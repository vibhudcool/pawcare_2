import { COLLECTIONS, repo } from "@/lib/db";
import { shiftDayKey, toDayKey } from "@/lib/dates";
import { countWords, htmlToPlainText, sanitizeHtml } from "@/lib/sanitize";
import { createStreakCelebration } from "@/services/celebrations.service";
import { evaluateAchievements } from "@/services/achievements.service";
import { notify } from "@/services/notifications.service";
import { recordPublishedEntry } from "@/services/streak.service";
import type {
  Attachment,
  CoupleRoom,
  DiaryComment,
  DiaryEntry,
  DiaryReaction,
  Mood,
  Paginated,
  Visibility,
} from "@/types";
import type { DiaryEntryInput, DraftSaveInput } from "@/validations/diary";

const entries = () => repo<DiaryEntry>(COLLECTIONS.diaryEntry);
const reactions = () => repo<DiaryReaction>(COLLECTIONS.diaryReaction);
const comments = () => repo<DiaryComment>(COLLECTIONS.diaryComment);

export type DiaryScope = "mine" | "partner" | "shared" | "favorites" | "drafts" | "room";

export type DiaryQuery = {
  scope: DiaryScope;
  page?: number;
  pageSize?: number;
  search?: string | null;
  mood?: Mood | null;
  tag?: string | null;
  from?: string | null;
  to?: string | null;
  monthKey?: string | null;
};

function baseFilter(room: CoupleRoom, userId: string, scope: DiaryScope): Record<string, unknown> {
  const partnerId = room.members.find((member) => member !== userId);
  switch (scope) {
    case "mine":
      return { roomId: room._id, authorId: userId, status: "published" };
    case "drafts":
      return { roomId: room._id, authorId: userId, status: "draft" };
    case "favorites":
      return { roomId: room._id, authorId: userId, status: "published", isFavorite: true };
    case "partner":
      return { roomId: room._id, authorId: partnerId, status: "published", visibility: "shared" };
    case "shared":
      return { roomId: room._id, status: "published", visibility: "shared" };
    default:
      return { roomId: room._id, status: "published", $or: [{ authorId: userId }, { visibility: "shared" }] };
  }
}

/**
 * Every diary read goes through the room filter, so a private entry can only
 * ever be returned to its author, and a URL with someone else's room id simply
 * matches nothing.
 */
export async function listDiaryEntries(
  room: CoupleRoom,
  userId: string,
  query: DiaryQuery,
): Promise<Paginated<DiaryEntry & { reactions: DiaryReaction[]; commentCount: number }>> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 12));
  const filter = baseFilter(room, userId, query.scope);

  if (query.search?.trim()) {
    filter.$and = [
      {
        $or: [
          { title: { $regex: query.search.trim().slice(0, 60), $options: "i" } },
          { plainText: { $regex: query.search.trim().slice(0, 60), $options: "i" } },
        ],
      },
    ];
  }
  if (query.mood) filter.mood = query.mood;
  if (query.tag) filter.tags = query.tag.toLowerCase();
  if (query.monthKey) {
    filter.dayKey = { $gte: `${query.monthKey}-01`, $lte: `${query.monthKey}-31` };
  }
  if (query.from || query.to) {
    filter.dayKey = {
      ...(query.from ? { $gte: query.from } : {}),
      ...(query.to ? { $lte: query.to } : {}),
    };
  }

  const [total, rows] = await Promise.all([
    entries().count(filter),
    entries().find(filter, {
      sort: { publishedAt: -1, updatedAt: -1 },
      skip: (page - 1) * pageSize,
      limit: pageSize,
    }),
  ]);

  const items = await Promise.all(
    rows.map(async (entry) => {
      const [entryReactions, commentCount] = await Promise.all([
        reactions().find({ entryId: entry._id }),
        comments().count({ entryId: entry._id }),
      ]);
      return { ...entry, reactions: entryReactions, commentCount };
    }),
  );

  return { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getEntryForViewer(entryId: string, room: CoupleRoom, userId: string) {
  // Defence in depth: callers already resolve the room through requireCouple(),
  // but a disconnected room must never render entries even if a stale object is
  // passed in.
  if (room.status !== "active" || !room.members.includes(userId)) return null;
  const entry = await entries().findById(entryId);
  if (!entry) return null;
  if (entry.roomId !== room._id) return null; // cross-room access is impossible
  if (entry.authorId !== userId && entry.visibility !== "shared") return null;
  if (entry.authorId !== userId && entry.status !== "published") return null;
  return entry;
}

export async function getEntryThread(entry: DiaryEntry) {
  const [entryReactions, entryComments] = await Promise.all([
    reactions().find({ entryId: entry._id }, { sort: { createdAt: 1 } }),
    comments().find({ entryId: entry._id }, { sort: { createdAt: 1 } }),
  ]);
  return { reactions: entryReactions, comments: entryComments };
}

export type SaveResult = {
  entry: DiaryEntry;
  milestone: number | null;
  published: boolean;
};

export async function createDiaryEntry(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  payload: DiaryEntryInput;
}): Promise<SaveResult> {
  const content = sanitizeHtml(input.payload.content);
  const plainText = htmlToPlainText(content);
  if (plainText.length === 0) throw new Error("Write something you want to remember");

  const now = new Date();
  const published = input.payload.status === "published";
  const entry = await entries().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    authorId: input.userId,
    title: input.payload.title.trim(),
    content,
    plainText,
    mood: input.payload.mood ?? null,
    tags: input.payload.tags ?? [],
    visibility: input.payload.visibility,
    status: input.payload.status,
    isFavorite: input.payload.isFavorite ?? false,
    // The day key is always derived on the server from the trusted timestamp.
    dayKey: toDayKey(published ? now : now, input.timezone),
    publishedAt: published ? now : null,
    attachments: input.payload.attachments ?? [],
    wordCount: countWords(plainText),
    updatedCount: 1,
    createdAt: now,
    updatedAt: now,
  } as DiaryEntry);

  const milestone = published ? await afterPublish({ entry, room: input.room, userId: input.userId, timezone: input.timezone }) : null;
  return { entry, milestone, published };
}

export async function updateDiaryEntry(input: {
  entryId: string;
  room: CoupleRoom;
  userId: string;
  timezone: string;
  payload: DiaryEntryInput;
}): Promise<SaveResult> {
  const existing = await entries().findById(input.entryId);
  if (!existing || existing.roomId !== input.room._id || existing.authorId !== input.userId) {
    throw new Error("That entry is not yours to edit");
  }

  const content = sanitizeHtml(input.payload.content);
  const plainText = htmlToPlainText(content);
  if (plainText.length === 0) throw new Error("Write something you want to remember");

  const now = new Date();
  const publishing = input.payload.status === "published" && existing.status === "draft";
  const updated = await entries().updateOne(
    { _id: existing._id, authorId: input.userId },
    {
      $set: {
        title: input.payload.title.trim(),
        content,
        plainText,
        mood: input.payload.mood ?? null,
        tags: input.payload.tags ?? [],
        visibility: input.payload.visibility,
        status: input.payload.status,
        isFavorite: input.payload.isFavorite ?? existing.isFavorite,
        dayKey: publishing ? toDayKey(now, input.timezone) : existing.dayKey,
        publishedAt: publishing ? now : existing.publishedAt,
        attachments: input.payload.attachments ?? existing.attachments,
        wordCount: countWords(plainText),
        updatedAt: now,
      },
      $inc: { updatedCount: 1 },
    },
  );
  if (!updated) throw new Error("That entry could not be updated");

  const milestone = publishing
    ? await afterPublish({ entry: updated, room: input.room, userId: input.userId, timezone: input.timezone })
    : null;
  return { entry: updated, milestone, published: input.payload.status === "published" };
}

/**
 * Runs after an entry becomes published. All side effects are idempotent:
 * the streak bump is guarded by a unique day key, achievements by unique codes,
 * celebrations by a unique celebration key.
 */
async function afterPublish(input: {
  entry: DiaryEntry;
  room: CoupleRoom;
  userId: string;
  timezone: string;
}): Promise<number | null> {
  const result = await recordPublishedEntry({
    userId: input.userId,
    roomId: input.room._id,
    timezone: input.timezone,
    publishedAt: input.entry.publishedAt ?? new Date(),
  });

  if (result.milestone) {
    await createStreakCelebration({ userId: input.userId, milestone: result.milestone });
  }

  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (partnerId && input.entry.visibility === "shared") {
    await notify({
      userId: partnerId,
      type: "new-shared-diary",
      title: `${input.entry.title}`,
      body: "A new shared page was added to your diary.",
      href: `/diary/${input.entry._id}`,
      roomId: input.room._id,
      actorId: input.userId,
    });
  }

  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return result.milestone;
}

/** Autosave. Drafts never touch streak or achievement state. */
export async function saveDraft(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  payload: DraftSaveInput;
}) {
  const content = sanitizeHtml(input.payload.content ?? "");
  const plainText = htmlToPlainText(content);
  const now = new Date();

  if (input.payload.entryId) {
    const existing = await entries().findById(input.payload.entryId);
    if (!existing || existing.authorId !== input.userId || existing.roomId !== input.room._id) {
      throw new Error("That draft is not yours");
    }
    if (existing.status === "published") {
      // Published entries are edited explicitly, never silently overwritten.
      return existing;
    }
    const updated = await entries().updateOne(
      { _id: existing._id },
      {
        $set: {
          title: input.payload.title?.slice(0, 140) ?? existing.title,
          content,
          plainText,
          mood: input.payload.mood ?? existing.mood,
          visibility: input.payload.visibility ?? existing.visibility,
          tags: input.payload.tags ?? existing.tags,
          attachments: input.payload.attachments ?? existing.attachments,
          wordCount: countWords(plainText),
          updatedAt: now,
        },
        $inc: { updatedCount: 1 },
      },
    );
    return updated as DiaryEntry;
  }

  return entries().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    authorId: input.userId,
    title: input.payload.title?.slice(0, 140) ?? "",
    content,
    plainText,
    mood: input.payload.mood ?? null,
    tags: input.payload.tags ?? [],
    visibility: input.payload.visibility ?? "private",
    status: "draft",
    isFavorite: false,
    dayKey: toDayKey(now, input.timezone),
    publishedAt: null,
    attachments: input.payload.attachments ?? [],
    wordCount: countWords(plainText),
    updatedCount: 1,
    createdAt: now,
    updatedAt: now,
  } as DiaryEntry);
}

export async function deleteDiaryEntry(entryId: string, userId: string) {
  const entry = await entries().findById(entryId);
  if (!entry || entry.authorId !== userId) return false;
  await Promise.all([
    reactions().deleteMany({ entryId }),
    comments().deleteMany({ entryId }),
  ]);
  const removed = await entries().deleteOne({ _id: entryId, authorId: userId });
  return removed > 0;
}

export async function toggleFavorite(entryId: string, userId: string) {
  const entry = await entries().findById(entryId);
  if (!entry || entry.authorId !== userId) return null;
  return entries().updateOne({ _id: entryId }, { $set: { isFavorite: !entry.isFavorite, updatedAt: new Date() } });
}

export async function reactToEntry(input: { entryId: string; emoji: string; room: CoupleRoom; userId: string }) {
  const entry = await getEntryForViewer(input.entryId, input.room, input.userId);
  if (!entry) return { status: "error" as const, error: "That entry is not available." };

  const existing = await reactions().findOne({ entryId: entry._id, userId: input.userId });
  if (existing) {
    if (existing.emoji === input.emoji) {
      await reactions().deleteOne({ _id: existing._id });
      return { status: "ok" as const, emoji: null };
    }
    await reactions().updateOne({ _id: existing._id }, { $set: { emoji: input.emoji, updatedAt: new Date() } });
    return { status: "ok" as const, emoji: input.emoji };
  }

  await reactions().insert({
    _id: crypto.randomUUID(),
    entryId: entry._id,
    roomId: input.room._id,
    userId: input.userId,
    emoji: input.emoji,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as DiaryReaction);

  if (entry.authorId !== input.userId) {
    await notify({
      userId: entry.authorId,
      type: "diary-reaction",
      title: `${input.emoji} on your diary`,
      body: "Your partner reacted to a page you shared.",
      href: `/diary/${entry._id}`,
      roomId: input.room._id,
      actorId: input.userId,
    });
  }
  return { status: "ok" as const, emoji: input.emoji };
}

export async function commentOnEntry(input: {
  entryId: string;
  body: string;
  room: CoupleRoom;
  userId: string;
}) {
  const entry = await getEntryForViewer(input.entryId, input.room, input.userId);
  if (!entry) return { status: "error" as const, error: "That entry is not available." };
  const body = input.body.trim().slice(0, 2000);
  if (!body) return { status: "error" as const, error: "Write a comment first." };

  const comment = await comments().insert({
    _id: crypto.randomUUID(),
    entryId: entry._id,
    roomId: input.room._id,
    userId: input.userId,
    body,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as DiaryComment);

  if (entry.authorId !== input.userId) {
    await notify({
      userId: entry.authorId,
      type: "diary-comment",
      title: "New comment on your diary",
      body: body.slice(0, 120),
      href: `/diary/${entry._id}`,
      roomId: input.room._id,
      actorId: input.userId,
    });
  }
  return { status: "ok" as const, comment };
}

export async function deleteComment(commentId: string, userId: string) {
  const comment = await comments().findById(commentId);
  if (!comment || comment.userId !== userId) return false;
  return (await comments().deleteOne({ _id: commentId })) > 0;
}

/** Diary calendar: published entries per day for the viewer's visible scope. */
export async function diaryCalendar(room: CoupleRoom, userId: string, from: string, to: string) {
  const rows = await entries().find({
    roomId: room._id,
    status: "published",
    dayKey: { $gte: from, $lte: to },
    $or: [{ authorId: userId }, { visibility: "shared" }],
  });
  const map: Record<string, { total: number; mine: number; partner: number }> = {};
  for (const row of rows) {
    const bucket = (map[row.dayKey] = map[row.dayKey] ?? { total: 0, mine: 0, partner: 0 });
    bucket.total += 1;
    if (row.authorId === userId) bucket.mine += 1;
    else bucket.partner += 1;
  }
  return map;
}

export async function diaryStats(room: CoupleRoom, userId: string) {
  const partnerId = room.members.find((member) => member !== userId) ?? "";
  const [mine, partner, drafts, favorites, sharedMine] = await Promise.all([
    entries().count({ roomId: room._id, authorId: userId, status: "published" }),
    entries().count({ roomId: room._id, authorId: partnerId, status: "published", visibility: "shared" }),
    entries().count({ roomId: room._id, authorId: userId, status: "draft" }),
    entries().count({ roomId: room._id, authorId: userId, isFavorite: true, status: "published" }),
    entries().count({ roomId: room._id, authorId: userId, visibility: "shared", status: "published" }),
  ]);
  return { mine, partner, drafts, favorites, sharedMine };
}

export async function recentEntries(room: CoupleRoom, userId: string, limit = 4) {
  return entries().find(
    { roomId: room._id, status: "published", $or: [{ authorId: userId }, { visibility: "shared" }] },
    { sort: { publishedAt: -1 }, limit },
  );
}

export async function entriesOnDay(room: CoupleRoom, userId: string, dayKey: string) {
  return entries().find(
    { roomId: room._id, status: "published", dayKey, $or: [{ authorId: userId }, { visibility: "shared" }] },
    { sort: { publishedAt: -1 } },
  );
}

/** Entries created on this month/day in previous years ("On this day"). */
export async function onThisDayEntries(room: CoupleRoom, userId: string, monthDay: string, currentYear: number) {
  const rows = await entries().find({
    roomId: room._id,
    status: "published",
    dayKey: { $regex: `-${monthDay}$` },
    $or: [{ authorId: userId }, { visibility: "shared" }],
  });
  return rows
    .filter((row) => Number(row.dayKey.slice(0, 4)) < currentYear)
    .sort((a, b) => b.dayKey.localeCompare(a.dayKey));
}

export async function monthKeysWithEntries(room: CoupleRoom, userId: string): Promise<string[]> {
  const days = (await entries().distinct("dayKey", {
    roomId: room._id,
    status: "published",
    $or: [{ authorId: userId }, { visibility: "shared" }],
  })) as string[];
  return [...new Set(days.map((day) => day.slice(0, 7)))].sort().reverse();
}

export async function lastNDays(room: CoupleRoom, userId: string, days = 7): Promise<string[]> {
  const today = toDayKey(new Date());
  const rows = await entries().distinct("dayKey", {
    roomId: room._id,
    status: "published",
    $or: [{ authorId: userId }, { visibility: "shared" }],
    dayKey: { $gte: shiftDayKey(today, -(days - 1)) },
  });
  return rows as string[];
}

export type { Visibility };
