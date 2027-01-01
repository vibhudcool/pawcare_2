import { describe, expect, it } from "vitest";

import { COLLECTIONS, repo } from "@/lib/db";
import { todayKey } from "@/lib/dates";
import { makeCouple } from "@/tests/factories";
import { createDiaryEntry, deleteDiaryEntry, listDiaryEntries, saveDraft, toggleFavorite, updateDiaryEntry } from "@/services/diary.service";
import { getStreakSummary, writingDays } from "@/services/streak.service";
import { createBucketItem, toggleBucketComplete, bucketProgress } from "@/services/bucket.service";
import { createMemory, listMemories } from "@/services/memories.service";
import { recordMood, todayMood } from "@/services/mood.service";

const TZ = "Asia/Kolkata";

describe("diary drafts, autosave and publishing", () => {
  it("keeps autosaved drafts out of streaks until they are published", async () => {
    const { a, room } = await makeCouple();

    const draft = await saveDraft({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { title: "Half a thought", content: "<p>started…</p>", visibility: "private" },
    });

    expect(draft.status).toBe("draft");
    expect(await writingDays(a.id)).toHaveLength(0);

    const autosaved = await saveDraft({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { entryId: draft._id, content: "<p>started… and finished.</p>" },
    });
    expect(autosaved.updatedCount).toBe(2);

    const published = await updateDiaryEntry({
      entryId: draft._id,
      room,
      userId: a.id,
      timezone: TZ,
      payload: {
        title: "Half a thought",
        content: "<p>started… and finished.</p>",
        visibility: "shared",
        status: "published",
      },
    });

    expect(published.entry.status).toBe("published");
    expect(published.entry.dayKey).toBe(todayKey(TZ));
    expect(published.entry.publishedAt).not.toBeNull();

    const summary = await getStreakSummary(a.id, TZ);
    expect(summary.current).toBe(1);
    expect(await writingDays(a.id)).toEqual([todayKey(TZ)]);
  });

  it("never silently overwrites a published page with a draft autosave", async () => {
    const { a, room } = await makeCouple();
    const published = await createDiaryEntry({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { title: "Published", content: "<p>keep me</p>", visibility: "private", status: "published" },
    });

    const result = await saveDraft({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { entryId: published.entry._id, content: "<p>overwritten?</p>" },
    });

    expect(result.status).toBe("published");
    expect(result.plainText).toBe("keep me");
  });

  it("refuses edits from someone who does not own the page", async () => {
    const { a, b, room } = await makeCouple();
    const entry = await createDiaryEntry({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { title: "Mine", content: "<p>mine</p>", visibility: "shared", status: "published" },
    });

    await expect(
      updateDiaryEntry({
        entryId: entry.entry._id,
        room,
        userId: b.id,
        timezone: TZ,
        payload: { title: "Hijacked", content: "<p>nope</p>", visibility: "shared", status: "published" },
      }),
    ).rejects.toThrow(/not yours/i);
  });

  it("filters favourites and excludes deleted pages", async () => {
    const { a, room } = await makeCouple();
    const kept = await createDiaryEntry({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { title: "Keep", content: "<p>keep</p>", visibility: "private", status: "published" },
    });
    const removed = await createDiaryEntry({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { title: "Gone", content: "<p>gone</p>", visibility: "private", status: "published" },
    });

    await toggleFavorite(kept.entry._id, a.id);
    await deleteDiaryEntry(removed.entry._id, a.id);

    const favorites = await listDiaryEntries(room, a.id, { scope: "favorites", pageSize: 20 });
    expect(favorites.items.map((entry) => entry._id)).toEqual([kept.entry._id]);
    const all = await listDiaryEntries(room, a.id, { scope: "mine", pageSize: 20 });
    expect(all.items).toHaveLength(1);
  });
});

describe("engagement services", () => {
  it("creates, completes and counts bucket items", async () => {
    const { a, room } = await makeCouple();
    const item = await createBucketItem({
      room,
      userId: a.id,
      payload: { title: "Sunrise", category: "travel", priority: "high", targetDate: null },
    });
    await toggleBucketComplete({ id: item._id, room, userId: a.id, timezone: TZ, completed: true });

    const items = await repo(COLLECTIONS.bucketListItem).find({ roomId: room._id });
    expect(bucketProgress(items as never)).toMatchObject({ total: 1, completed: 1, percent: 100 });
  });

  it("stores one mood per member per day and updates it in place", async () => {
    const { a, room } = await makeCouple();
    await recordMood({ room, userId: a.id, timezone: TZ, payload: { mood: "calm", visibility: "shared" } });
    await recordMood({
      room,
      userId: a.id,
      timezone: TZ,
      payload: { mood: "loved", note: "better now", visibility: "shared" },
    });

    const rows = await repo(COLLECTIONS.moodEntry).find({ userId: a.id });
    expect(rows).toHaveLength(1);
    const today = await todayMood(a.id, TZ);
    expect(today?.mood).toBe("loved");
    expect(today?.note).toBe("better now");
  });

  it("lists memories for the room only", async () => {
    const { a, room } = await makeCouple();
    await createMemory({
      room,
      userId: a.id,
      timezone: TZ,
      payload: {
        title: "First trip",
        date: new Date("2026-03-01T00:00:00.000Z"),
        category: "travel",
        isFavorite: true,
        media: [],
      },
    });

    const page = await listMemories(room, { page: 1, pageSize: 10 });
    expect(page.total).toBe(1);
    expect(page.items[0].title).toBe("First trip");
  });
});
