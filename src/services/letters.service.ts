import { COLLECTIONS, repo } from "@/lib/db";
import { evaluateAchievements } from "@/services/achievements.service";
import { sendLetterUnlockedEmail } from "@/lib/mail";
import { notify } from "@/services/notifications.service";
import { getUserById } from "@/services/profiles.service";
import type { Attachment, CoupleRoom, LoveLetter } from "@/types";

const letters = () => repo<LoveLetter>(COLLECTIONS.loveLetter);

/** A letter is only "unlocked" when the server clock says so. */
export function isUnlocked(letter: Pick<LoveLetter, "unlockAt" | "kind">, now = new Date()): boolean {
  if (letter.kind === "open-when") return true;
  return new Date(letter.unlockAt).getTime() <= now.getTime();
}

/** Public shape sent to the browser: content is stripped while sealed, so the
 * recipient can never read it from the network tab before unlock time. */
export type LetterView = {
  id: string;
  title: string;
  toUserId: string;
  fromUserId: string;
  unlockAt: Date;
  locked: boolean;
  opened: boolean;
  kind: LoveLetter["kind"];
  openWhenCategory: string | null;
  createdAt: Date;
  content?: string;
  attachments?: Attachment[];
  daysRemaining: number;
};

function toView(letter: LoveLetter, viewerId: string, now = new Date()): LetterView {
  const unlocked = isUnlocked(letter, now);
  const isRecipient = letter.toUserId === viewerId;
  const isSender = letter.fromUserId === viewerId;
  const canRead = unlocked && (isRecipient || isSender);
  const daysRemaining = Math.max(
    0,
    Math.ceil((new Date(letter.unlockAt).getTime() - now.getTime()) / 86_400_000),
  );
  return {
    id: letter._id,
    title: letter.title,
    toUserId: letter.toUserId,
    fromUserId: letter.fromUserId,
    unlockAt: letter.unlockAt,
    locked: !unlocked,
    opened: Boolean(letter.openedAt),
    kind: letter.kind,
    openWhenCategory: letter.openWhenCategory ?? null,
    createdAt: letter.createdAt,
    daysRemaining,
    ...(canRead ? { content: letter.content, attachments: letter.attachments } : {}),
  };
}

export async function listFutureLetters(room: CoupleRoom, viewerId: string) {
  const rows = await letters().find(
    { roomId: room._id, kind: "future", $or: [{ toUserId: viewerId }, { fromUserId: viewerId }] },
    { sort: { unlockAt: 1 } },
  );
  const now = new Date();
  return rows.map((letter) => toView(letter, viewerId, now));
}

export async function listOpenWhenLetters(room: CoupleRoom, viewerId: string) {
  const rows = await letters().find(
    { roomId: room._id, kind: "open-when", toUserId: viewerId },
    { sort: { createdAt: -1 } },
  );
  return rows.map((letter) => toView(letter, viewerId));
}

export async function getLetterForViewer(letterId: string, room: CoupleRoom, viewerId: string) {
  const letter = await letters().findById(letterId);
  if (!letter || letter.roomId !== room._id) return null;
  if (letter.toUserId !== viewerId && letter.fromUserId !== viewerId) return null;
  return toView(letter, viewerId);
}

export async function createFutureLetter(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  title: string;
  content: string;
  unlockAt: Date;
  attachments?: Attachment[];
  template?: string | null;
}) {
  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (!partnerId) throw new Error("You need a connected partner to write a letter.");
  const letter = await letters().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    fromUserId: input.userId,
    toUserId: partnerId,
    title: input.title,
    content: input.content,
    unlockAt: input.unlockAt,
    attachments: input.attachments ?? [],
    template: input.template ?? null,
    kind: "future",
    openWhenCategory: null,
    openedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as LoveLetter);

  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return letter;
}

export async function createOpenWhenLetter(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  title: string;
  content: string;
  category: string;
  attachments?: Attachment[];
}) {
  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (!partnerId) throw new Error("You need a connected partner to write a letter.");
  const letter = await letters().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    fromUserId: input.userId,
    toUserId: partnerId,
    title: input.title,
    content: input.content,
    // Open-when letters are always available: they are support, not suspense.
    unlockAt: new Date(),
    attachments: input.attachments ?? [],
    template: null,
    kind: "open-when",
    openWhenCategory: input.category,
    openedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as LoveLetter);

  await notify({
    userId: partnerId,
    type: "letter-unlocked",
    title: "A new open-when letter is waiting",
    body: `“${input.title}” was added for the moments you might need it.`,
    href: "/open-when",
    roomId: input.room._id,
    actorId: input.userId,
  });
  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return letter;
}

export async function openLetter(letterId: string, room: CoupleRoom, viewerId: string) {
  const letter = await letters().findById(letterId);
  if (!letter || letter.roomId !== room._id) return null;
  if (letter.toUserId !== viewerId && letter.fromUserId !== viewerId) return null;
  if (!isUnlocked(letter)) return null;
  if (!letter.openedAt) {
    await letters().updateOne({ _id: letter._id }, { $set: { openedAt: new Date(), updatedAt: new Date() } });
    if (letter.fromUserId !== viewerId) {
      await notify({
        userId: letter.fromUserId,
        type: "letter-unlocked",
        title: "Your letter was opened",
        body: `They just read “${letter.title}”.`,
        href: "/letters",
        roomId: room._id,
        actorId: viewerId,
      });
    }
  }
  return letter;
}

export async function deleteLetter(letterId: string, userId: string) {
  const letter = await letters().findById(letterId);
  if (!letter || letter.fromUserId !== userId) return false;
  if (letter.openedAt) return false; // read letters are part of the shared story
  return (await letters().deleteOne({ _id: letterId })) > 0;
}

/** Called by the scheduled job: notifies recipients of newly unlocked letters
 * without ever including the letter body in the email or push payload. */
export async function processLetterUnlocks(now = new Date()): Promise<number> {
  const candidates = await letters().find({
    kind: "future",
    unlockAt: { $lte: now },
    unlockedNotifiedAt: { $exists: false },
  });
  let notified = 0;
  for (const letter of candidates) {
    const recipient = await getUserById(letter.toUserId);
    const sender = await getUserById(letter.fromUserId);
    if (!recipient) continue;
    await notify({
      userId: recipient.id,
      type: "letter-unlocked",
      title: "A letter just unlocked",
      body: `“${letter.title}” from ${sender?.name ?? "your partner"} is ready to be opened.`,
      href: "/letters",
      roomId: letter.roomId,
      actorId: letter.fromUserId,
    });
    await sendLetterUnlockedEmail({
      to: recipient.email,
      fromName: sender?.name ?? "your partner",
      title: letter.title,
    });
    await letters().updateOne(
      { _id: letter._id },
      { $set: { unlockedNotifiedAt: now, updatedAt: new Date() } },
    );
    notified += 1;
  }
  return notified;
}

export async function letterStats(room: CoupleRoom, userId: string) {
  const rows = await letters().find({ roomId: room._id });
  const now = new Date();
  return {
    written: rows.filter((row) => row.fromUserId === userId).length,
    sealedForYou: rows.filter((row) => row.toUserId === userId && row.kind === "future" && !isUnlocked(row, now))
      .length,
    readyToOpen: rows.filter((row) => row.toUserId === userId && row.kind === "future" && isUnlocked(row, now) && !row.openedAt)
      .length,
    openWhen: rows.filter((row) => row.toUserId === userId && row.kind === "open-when").length,
  };
}
