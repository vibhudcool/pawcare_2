import { describe, expect, it } from "vitest";

import { COLLECTIONS, repo } from "@/lib/db";
import { shiftDayKey, todayKey } from "@/lib/dates";
import { makeCouple, makeRoom, makeUser, makeProfile } from "@/tests/factories";
import { createDiaryEntry, getEntryForViewer, listDiaryEntries } from "@/services/diary.service";
import { createFutureLetter, getLetterForViewer } from "@/services/letters.service";
import { todayQuestionState, submitAnswer } from "@/services/questions.service";
import { acceptInvitation, disconnectRelationship, sendPartnerRequest, getActiveRoom } from "@/services/couple.service";
import { evaluateAchievements } from "@/services/achievements.service";
import { storeLocalUpload, getLocalAsset } from "@/services/media.service";
import { partnerLatestSharedMood, recordMood, roomMoodHistory } from "@/services/mood.service";
import type { CoupleRoom, PartnerInvitation } from "@/types";

const TZ = "Asia/Kolkata";

async function publish(
  room: Awaited<ReturnType<typeof makeCouple>>["room"],
  userId: string,
  visibility: "private" | "shared",
  title = "Entry",
) {
  return createDiaryEntry({
    room,
    userId,
    timezone: TZ,
    payload: { title, content: "<p>Something worth keeping.</p>", visibility, status: "published", tags: [] },
  });
}

describe("couple-room isolation", () => {
  it("never shows a private entry to the partner", async () => {
    const { a, b, room } = await makeCouple();
    const saved = await publish(room, a.id, "private", "Only mine");

    expect(await getEntryForViewer(saved.entry._id, room, b.id)).toBeNull();
    expect(await getEntryForViewer(saved.entry._id, room, a.id)).not.toBeNull();

    const partnerFeed = await listDiaryEntries(room, b.id, { scope: "partner", pageSize: 50 });
    expect(partnerFeed.items.map((entry) => entry._id)).not.toContain(saved.entry._id);
  });

  it("shows shared entries to the partner", async () => {
    const { a, b, room } = await makeCouple();
    const saved = await publish(room, a.id, "shared", "Ours");
    expect(await getEntryForViewer(saved.entry._id, room, b.id)).not.toBeNull();
  });

  it("blocks cross-room access (IDOR)", async () => {
    const { a, room } = await makeCouple();
    const saved = await publish(room, a.id, "shared", "Private to room one");

    const otherA = await makeUser({ name: "Someone else" });
    const otherB = await makeUser({ name: "Their partner" });
    await makeProfile(otherA);
    await makeProfile(otherB);
    const otherRoom = await makeRoom(otherA, otherB);

    expect(await getEntryForViewer(saved.entry._id, otherRoom, otherA.id)).toBeNull();
  });

  it("requires room membership to fetch a stored file", async () => {
    const { a, room } = await makeCouple();
    const attachment = await storeLocalUpload({
      roomId: room._id,
      ownerId: a.id,
      kind: "image",
      mimeType: "image/png",
      filename: "photo.png",
      bytes: Buffer.from("not-really-a-png"),
    });

    expect(await getLocalAsset(attachment.assetId, room)).not.toBeNull();

    const outsider = await makeUser();
    const outsiderPartner = await makeUser();
    const otherRoom = await makeRoom(outsider, outsiderPartner);
    expect(await getLocalAsset(attachment.assetId, otherRoom)).toBeNull();
  });
});

describe("partner connection invariants", () => {
  it("only ever creates one active room per pair and rejects a second accept", async () => {
    const a = await makeUser({ name: "A", email: "a@example.com" });
    const b = await makeUser({ name: "B", email: "b@example.com" });
    await makeProfile(a);
    await makeProfile(b);

    const sent = await sendPartnerRequest({ userId: a.id, partnerEmail: b.email });
    expect(sent.status).toBe("sent");

    const invitation = await repo<PartnerInvitation>(COLLECTIONS.partnerInvitation).findOne({
      fromUserId: a.id,
      toEmail: b.email,
      status: "pending",
    });
    expect(invitation).toBeTruthy();

    const first = await acceptInvitation(b.id, invitation!._id);
    expect(first.status).toBe("ok");

    const second = await acceptInvitation(b.id, invitation!._id);
    expect(second.status).toBe("error");

    const rooms = await repo(COLLECTIONS.coupleRoom).find({ status: "active" });
    expect(rooms).toHaveLength(1);
  });

  it("refuses self-pairing", async () => {
    const a = await makeUser({ email: "self@example.com" });
    await makeProfile(a);
    const result = await sendPartnerRequest({ userId: a.id, partnerEmail: a.email });
    expect(result.status).toBe("error");
  });

  it("revokes access on disconnect without transferring memories", async () => {
    const { a, b, room } = await makeCouple();
    await publish(room, a.id, "shared", "Ours once");

    const result = await disconnectRelationship(a.id, "DISCONNECT");
    expect(result.status).toBe("ok");

    expect(await getActiveRoom(a.id)).toBeNull();
    expect(await getActiveRoom(b.id)).toBeNull();

    // The old room keeps the rows (nothing is deleted or transferred), but the
    // access path is closed: even a stale room object cannot render them.
    const entries = await repo(COLLECTIONS.diaryEntry).find({ authorId: a.id });
    expect(entries).toHaveLength(1);
    const closedRoom = await repo<CoupleRoom>(COLLECTIONS.coupleRoom).findById(room._id);
    expect(closedRoom?.status).toBe("disconnected");
    expect(await getEntryForViewer(entries[0]._id, closedRoom!, b.id)).toBeNull();
  });
});

describe("future letters stay sealed", () => {
  it("withholds content until the server clock passes the unlock moment", async () => {
    const { a, b, room } = await makeCouple();
    const letter = await createFutureLetter({
      room,
      userId: a.id,
      timezone: TZ,
      title: "Later",
      content: "<p>Secret words</p>",
      unlockAt: new Date(Date.now() + 86_400_000),
    });

    const sealed = await getLetterForViewer(letter._id, room, b.id);
    expect(sealed?.locked).toBe(true);
    expect(sealed?.content).toBeUndefined();

    const alreadyUnlocked = await createFutureLetter({
      room,
      userId: a.id,
      timezone: TZ,
      title: "Soon",
      content: "<p>Visible words</p>",
      unlockAt: new Date(Date.now() + 1000),
    });
    await repo(COLLECTIONS.loveLetter).updateOne(
      { _id: alreadyUnlocked._id },
      { $set: { unlockAt: new Date(Date.now() - 1000) } },
    );
    const open = await getLetterForViewer(alreadyUnlocked._id, room, b.id);
    expect(open?.locked).toBe(false);
    expect(open?.content).toContain("Visible words");
  });
});

describe("daily question reveal", () => {
  it("reveals both answers only after both partners submit", async () => {
    const { a, b, room } = await makeCouple();
    const initial = await todayQuestionState(room, a.id, TZ);
    expect(initial).toBeTruthy();

    await submitAnswer({ room, userId: a.id, timezone: TZ, questionId: initial!.question._id, answer: "Mine" });
    const halfway = await todayQuestionState(room, a.id, TZ);
    expect(halfway?.revealed).toBe(false);
    expect(halfway?.partnerAnswer).toBeNull();

    await submitAnswer({ room, userId: b.id, timezone: TZ, questionId: initial!.question._id, answer: "Theirs" });
    const revealed = await todayQuestionState(room, a.id, TZ);
    expect(revealed?.revealed).toBe(true);
    expect(revealed?.myAnswer?.answer).toBe("Mine");
    expect(revealed?.partnerAnswer?.answer).toBe("Theirs");
  });
});

describe("achievements are idempotent", () => {
  it("does not duplicate unlocks when evaluated twice", async () => {
    const { a, room } = await makeCouple();
    await publish(room, a.id, "shared", "First page");

    await evaluateAchievements({ userId: a.id, room, timezone: TZ });
    await evaluateAchievements({ userId: a.id, room, timezone: TZ });

    const unlocks = await repo(COLLECTIONS.userAchievement).find({ userId: a.id });
    const codes = unlocks.map((unlock) => unlock.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("trusted timestamps", () => {
  it("derives the day key on the server from the publish time", async () => {
    const { a, room } = await makeCouple();
    const saved = await publish(room, a.id, "shared", "Today");
    expect(saved.entry.dayKey).toBe(todayKey(TZ));
    expect(saved.entry.dayKey).not.toBe(shiftDayKey(todayKey(TZ), 3));
  });
});

describe("mood privacy", () => {
  it("keeps a private mood out of everything the partner can see", async () => {
    const { a, b, room } = await makeCouple();
    const timezone = "Asia/Kolkata";

    await recordMood({
      room,
      userId: a.id,
      timezone,
      payload: { mood: "sad", note: "I need a minute", visibility: "private" },
    });

    expect(await partnerLatestSharedMood(room, b.id)).toBeNull();
    expect(await roomMoodHistory(room)).toHaveLength(0);

    // Sharing a later mood makes only that day visible — never the earlier one.
    await recordMood({ room, userId: a.id, timezone, payload: { mood: "calm", visibility: "shared" } });
    const shared = await roomMoodHistory(room);
    expect(shared).toHaveLength(1);
    expect(shared[0].mood).toBe("calm");
    expect(shared[0].note ?? null).toBeNull();
    expect((await partnerLatestSharedMood(room, b.id))?.mood).toBe("calm");
  });
});
