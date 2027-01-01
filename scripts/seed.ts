/* eslint-disable no-console */
/**
 * Between Us — development seed.
 *
 * Creates two fully-connected couples, one pending invitation, a spread of
 * diary pages, memories, letters, moods, questions and bucket-list items so the
 * dashboard, streaks, achievements and admin analytics all have real data.
 *
 * Run with:  npm run db:seed
 *
 * Safe to re-run: it clears the seeded demo accounts first (matched by email)
 * and never touches other users. It refuses to run when NODE_ENV=production
 * unless SEED_ALLOW_PRODUCTION=1 is set explicitly.
 */
import { getAuth } from "@/lib/auth";
import { COLLECTIONS, repo } from "@/lib/db";
import { getLocalDatabase } from "@/lib/db/local-store";
import { shiftDayKey, todayKey } from "@/lib/dates";
import { DEFAULT_PRIVACY } from "@/services/profiles.service";
import { acceptInvitation, sendPartnerRequest, updateRoomSettings } from "@/services/couple.service";
import { createDiaryEntry } from "@/services/diary.service";
import { createMemory } from "@/services/memories.service";
import { createFutureLetter, createOpenWhenLetter } from "@/services/letters.service";
import { recordMood } from "@/services/mood.service";
import { ensureQuestionLibrary, questionForDay, submitAnswer } from "@/services/questions.service";
import { createBucketItem, toggleBucketComplete } from "@/services/bucket.service";
import { createSpecialEvent } from "@/services/calendar.service";
import { sendAffection } from "@/services/affection.service";
import { recordPublishedEntry } from "@/services/streak.service";
import { evaluateAchievements } from "@/services/achievements.service";
import { completeOnboarding, ensureProfile } from "@/services/profiles.service";
import type { AuthUser, CoupleRoom, DiaryEntry, Mood } from "@/types";

const PASSWORD = process.env.SEED_PASSWORD ?? "Heartbeat123";

type SeedUser = {
  name: string;
  email: string;
  city: string;
  bio: string;
  streakDays: number;
};

const COUPLES: Array<{ a: SeedUser; b: SeedUser; timezone: string; relationshipStart: string; roomId: string }> = [
  {
    a: {
      name: "Aarav Kapoor",
      email: "aarav@example.com",
      city: "Mumbai",
      bio: "Writes everything down. Makes terrible chai, excellent playlists.",
      streakDays: 47,
    },
    b: {
      name: "Meera Iyer",
      email: "meera@example.com",
      city: "Bengaluru",
      bio: "Plant parent, night owl, collects postcards she never posts.",
      streakDays: 33,
    },
    timezone: "Asia/Kolkata",
    relationshipStart: "2023-02-14",
    roomId: "room-seed-aarav-meera",
  },
  {
    a: {
      name: "Rohan Sethi",
      email: "rohan@example.com",
      city: "Delhi",
      bio: "Cycles everywhere. Photographs the sky more than the people.",
      streakDays: 12,
    },
    b: {
      name: "Sana Qureshi",
      email: "sana@example.com",
      city: "Jaipur",
      bio: "Architect. Buys notebooks she is afraid to ruin.",
      streakDays: 15,
    },
    timezone: "Asia/Kolkata",
    relationshipStart: "2024-06-01",
    roomId: "room-seed-rohan-sana",
  },
];

const SOLO: SeedUser & { inviteEmail: string } = {
  name: "Kabir Nair",
  email: "kabir@example.com",
  city: "Kochi",
  bio: "Waiting for someone who replies to long messages.",
  streakDays: 0,
  inviteEmail: "ananya@example.com",
};

const TITLES = [
  "The rain that refused to stop",
  "Our first proper fight",
  "Chai at 2am",
  "Her laugh in the auto",
  "The balcony light",
  "A very small Sunday",
  "Missing you on a Tuesday",
  "The map I drew to your flat",
  "Cooking disaster #4",
  "Your jacket still smells like you",
  "Almost missed the train",
  "The good kind of tired",
];

const SNIPPETS = [
  "<p>We stood under the shop awning for forty minutes and pretended we were not enjoying being stuck.</p><p>You said the rain sounded like applause. I have thought about that every day since.</p>",
  "<p>I was wrong about the thing. It took me three days to say it and four seconds for you to forgive me.</p><p>Note to self: say the hard thing sooner.</p>",
  "<p>Two cups, one spoon, the gas stove clicking at 2am. Not romantic to anyone else. Perfect to me.</p>",
  "<p>You laughed at my joke for six seconds too long, then the auto driver turned around to look. <em>Worth it.</em></p>",
  "<p>Ate the same dinner as yesterday because neither of us wanted to decide. Watched the lights go out in the building opposite.</p>",
  "<p>I keep thinking about how you held the door when I was carrying too much.</p>",
];

const MOODS: Mood[] = ["happy", "calm", "loved", "excited", "missing-you", "stressed", "tired"];

async function clearSeededData(emails: string[]) {
  const db = getLocalDatabase();
  const userIds = new Set<string>();
  for (const row of db.user ?? []) {
    if (emails.includes(String(row.email))) userIds.add(String(row.id ?? row._id));
  }
  if (userIds.size === 0) return;

  const roomIds = new Set<string>();
  for (const room of db[COLLECTIONS.coupleRoom] ?? []) {
    if ((room.members as string[]).some((member) => userIds.has(member))) roomIds.add(String(room._id));
  }

  for (const table of Object.keys(db)) {
    if (table === "user" || table === "account") continue;
    db[table] = db[table].filter((doc: Record<string, unknown>) => {
      const userId = doc.userId ?? doc.authorId ?? doc.fromUserId ?? doc.ownerId ?? doc.createdBy;
      const roomId = doc.roomId ?? doc._id;
      const invitationSides = [doc.fromUserId, doc.toUserId].filter(Boolean) as string[];
      if (userId && userIds.has(String(userId))) return false;
      if (invitationSides.some((id) => userIds.has(id))) return false;
      if (roomId && roomIds.has(String(roomId))) return false;
      return true;
    });
  }
  db.user = (db.user ?? []).filter((doc: Record<string, unknown>) => !userIds.has(String(doc.id ?? doc._id)));
  db.account = (db.account ?? []).filter((doc: Record<string, unknown>) => !userIds.has(String(doc.userId)));
  db.session = (db.session ?? []).filter((doc: Record<string, unknown>) => !userIds.has(String(doc.userId)));
  const store = globalThis as typeof globalThis & { __betweenUsDirty?: boolean; __betweenUsDb?: unknown };
  store.__betweenUsDirty = true;
  store.__betweenUsDb = db;
}

async function createUser(seed: SeedUser): Promise<AuthUser> {
  const auth = await getAuth();
  const result = await auth.api.signUpEmail({
    body: { name: seed.name, email: seed.email, password: PASSWORD },
  });
  const userId = result.user.id;

  // Mark verified so seeded accounts can sign in during development.
  const users = repo<{ _id: string; id: string; emailVerified: boolean }>(COLLECTIONS.user);
  const record = await users.findOne({ id: userId });
  if (record) await users.updateOne({ _id: record._id }, { $set: { emailVerified: true } });

  const user = {
    id: userId,
    name: seed.name,
    email: seed.email,
    image: null,
  } as unknown as AuthUser;

  await ensureProfile(user);
  await completeOnboarding(userId, {
    fullName: seed.name,
    nickname: seed.name.split(" ")[0],
    bio: seed.bio,
    timezone: "Asia/Kolkata",
    onboardingComplete: true,
    onboardingStep: 4,
    privacy: DEFAULT_PRIVACY,
  });
  return user;
}

async function connectCouple(a: AuthUser, b: AuthUser, relationshipStart: string): Promise<CoupleRoom> {
  const sent = await sendPartnerRequest({ userId: a.id, partnerEmail: b.email });
  if (sent.status === "error") throw new Error(`Invitation failed: ${sent.error}`);
  const invitations = repo<{ _id: string; toUserId: string; status: string }>(COLLECTIONS.partnerInvitation);
  const invitation = await invitations.findOne({ toUserId: b.id, status: "pending" });
  if (!invitation) throw new Error(`No pending invitation for ${b.email}`);
  const result = await acceptInvitation(b.id, invitation._id);
  if (result.status !== "ok") throw new Error(`Could not connect ${a.email} and ${b.email}: ${result.error}`);
  const connectedAt = new Date(`${relationshipStart}T00:00:00.000Z`);
  await updateRoomSettings(result.room._id, a.id, {
    relationshipStartDate: connectedAt,
    anniversaryDate: connectedAt,
  });
  return (await repo<CoupleRoom>(COLLECTIONS.coupleRoom).findById(result.room._id)) ?? result.room;
}

async function publishHistory(input: {
  user: AuthUser;
  room: CoupleRoom;
  days: number;
  seedIndex: number;
}) {
  const timezone = input.room.timezone || "Asia/Kolkata";
  const today = todayKey(timezone);

  for (let offset = input.days; offset >= 0; offset -= 1) {
    // Leave a couple of natural gaps so heatmaps and streak maths look real.
    if (offset !== 0 && (offset + input.seedIndex) % 9 === 0) continue;
    const dayKey = shiftDayKey(today, -offset);
    const publishedAt = new Date(`${dayKey}T13:${String(10 + (offset % 40)).padStart(2, "0")}:00.000Z`);
    const title = TITLES[(offset + input.seedIndex) % TITLES.length];
    const content = SNIPPETS[(offset + input.seedIndex) % SNIPPETS.length];

    const saved = await createDiaryEntry({
      room: input.room,
      userId: input.user.id,
      timezone,
      payload: {
        title,
        content,
        mood: MOODS[(offset + input.seedIndex) % MOODS.length],
        tags: ["us", offset % 3 === 0 ? "ordinary-day" : "date-night"],
        visibility: offset % 4 === 0 ? "private" : "shared",
        status: "published",
        attachments: [],
        isFavorite: offset % 7 === 0,
      },
    }).catch((error) => {
      console.warn(`  ! could not create entry for ${input.user.email}:`, (error as Error).message);
      return null;
    });

    if (!saved) continue;
    // Rewrite the trusted timestamps so seeded history lands on the right days.
    const entries = repo<DiaryEntry>(COLLECTIONS.diaryEntry);
    await entries.updateOne(
      { _id: saved.entry._id },
      { $set: { publishedAt, dayKey: toSeedDayKey(publishedAt, timezone), createdAt: publishedAt, updatedAt: publishedAt } },
    );
    if (saved.published) {
      await recordPublishedEntry({
        userId: input.user.id,
        roomId: input.room._id,
        timezone,
        publishedAt,
      });
    }
  }
}

function toSeedDayKey(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

async function seedExtras(a: AuthUser, b: AuthUser, room: CoupleRoom, index: number) {
  const timezone = room.timezone || "Asia/Kolkata";

  await createMemory({
    room,
    userId: a.id,
    timezone,
    payload: {
      title: "The night the power went out",
      description: "We ate cold parathas on the floor and you told me your worst fear. I told you mine.",
      date: new Date(`${shiftDayKey(todayKey(timezone), -120)}T00:00:00.000Z`),
      location: index === 0 ? "Bandra, Mumbai" : "Hauz Khas, Delhi",
      category: "special-moment",
      mood: "loved",
      isFavorite: true,
      media: [],
      albumId: null,
    },
  });

  await createMemory({
    room,
    userId: b.id,
    timezone,
    payload: {
      title: "First trip together",
      description: "Sunburn, one shared pair of sunglasses, ninety photos of the same beach.",
      date: new Date(`${shiftDayKey(todayKey(timezone), -300)}T00:00:00.000Z`),
      location: "Goa",
      category: "travel",
      mood: "happy",
      isFavorite: false,
      media: [],
      albumId: null,
    },
  });

  await createFutureLetter({
    room,
    userId: a.id,
    timezone,
    title: "Open this on our next anniversary",
    content: "<p>If you are reading this, we made it another year. I still think the rain sounds like applause.</p>",
    unlockAt: new Date(`${shiftDayKey(todayKey(timezone), -1)}T09:00:00.000Z`),
    template: "anniversary",
  });

  await createFutureLetter({
    room,
    userId: b.id,
    timezone,
    title: "For the day you doubt yourself",
    content: "<p>You are allowed to be a work in progress and still be the best thing in my life.</p>",
    unlockAt: new Date(`${shiftDayKey(todayKey(timezone), 200)}T09:00:00.000Z`),
    template: null,
  });

  await createOpenWhenLetter({
    room,
    userId: b.id,
    timezone,
    title: "Open when you miss me",
    content: "<p>Recall the auto ride. Recall the chai. Now go drink water.</p>",
    category: "miss-me",
  });

  await createBucketItem({
    room,
    userId: a.id,
    payload: {
      title: "See the northern lights",
      description: "Tromsø in February. Bring every jacket we own.",
      category: "travel",
      priority: "high",
      targetDate: new Date(`${shiftDayKey(todayKey(timezone), 300)}T00:00:00.000Z`),
    },
  });

  const done = await createBucketItem({
    room,
    userId: b.id,
    payload: {
      title: "Cook one proper meal together",
      category: "experiences",
      priority: "medium",
      description: "Not pasta. Something with a recipe.",
      targetDate: null,
    },
  });
  await toggleBucketComplete({ id: done._id, room, userId: b.id, timezone, completed: true }).catch(() => null);

  await createSpecialEvent({
    room,
    userId: a.id,
    payload: {
      title: "Our anniversary",
      date: new Date(`${todayKey(timezone).slice(0, 4)}-02-14T00:00:00.000Z`),
      type: "anniversary",
      recurring: "yearly",
      description: "Same table, same order, same argument about dessert.",
    },
  });

  await sendAffection({ room, userId: a.id, timezone, type: "hug", message: "Just because." }).catch(() => null);
  await sendAffection({ room, userId: b.id, timezone, type: "kiss" }).catch(() => null);

  await recordMood({
    room,
    userId: a.id,
    timezone,
    payload: { mood: "loved", note: "Good day.", visibility: "shared" },
  });
  await recordMood({ room, userId: b.id, timezone, payload: { mood: "calm", visibility: "shared" } });

  await ensureQuestionLibrary();
  const question = await questionForDay(todayKey(timezone));
  if (question) {
    await submitAnswer({ room, userId: a.id, timezone, questionId: question._id, answer: "The way you hum when you cook." }).catch(
      () => null,
    );
    await submitAnswer({ room, userId: b.id, timezone, questionId: question._id, answer: "Your laugh in the auto." }).catch(
      () => null,
    );
  }

  await evaluateAchievements({ userId: a.id, room, timezone });
  await evaluateAchievements({ userId: b.id, room, timezone });
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PRODUCTION !== "1") {
    console.error("Refusing to seed production. Set SEED_ALLOW_PRODUCTION=1 to override.");
    process.exit(1);
  }

  const emails = [...COUPLES.flatMap((couple) => [couple.a.email, couple.b.email]), SOLO.email];
  console.log("· clearing previous demo data…");
  await clearSeededData(emails);

  for (const [index, couple] of COUPLES.entries()) {
    console.log(`· seeding couple ${index + 1}: ${couple.a.name} + ${couple.b.name}`);
    const a = await createUser(couple.a);
    const b = await createUser(couple.b);
    const room = await connectCouple(a, b, couple.relationshipStart);
    await publishHistory({ user: a, room, days: couple.a.streakDays, seedIndex: index });
    await publishHistory({ user: b, room, days: couple.b.streakDays, seedIndex: index + 1 });
    await seedExtras(a, b, room, index);
  }

  console.log("· seeding a solo member with a pending invitation");
  const solo = await createUser(SOLO);
  await sendPartnerRequest({ userId: solo.id, partnerEmail: SOLO.inviteEmail });

  console.log("\nDone. Sign in with any seeded account:");
  for (const couple of COUPLES) {
    console.log(`  ${couple.a.email} / ${PASSWORD}`);
    console.log(`  ${couple.b.email} / ${PASSWORD}`);
  }
  console.log(`  ${SOLO.email} / ${PASSWORD}  (waiting on a partner)`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
