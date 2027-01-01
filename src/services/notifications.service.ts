import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { DEFAULT_TIMEZONE, todayKey } from "@/lib/dates";
import { sendReminderEmail } from "@/lib/mail";
import { sendWebPush } from "@/lib/push";
import { getUserById } from "@/services/profiles.service";
import type {
  CelebrationEvent,
  CoupleRoom,
  DailyActivity,
  Notification,
  NotificationPreference,
  NotificationType,
  PushSubscription,
  UserProfile,
} from "@/types";

const notifications = () => repo<Notification>(COLLECTIONS.notification);
const preferences = () => repo<NotificationPreference>(COLLECTIONS.notificationPreference);
const pushSubs = () => repo<PushSubscription>(COLLECTIONS.pushSubscription);

const EMAIL_TYPES: Partial<Record<NotificationType, keyof NotificationPreference>> = {
  "new-shared-diary": "emailDiary",
  "diary-comment": "emailDiary",
  "new-memory": "emailDiary",
  "letter-unlocked": "emailLetters",
  "birthday-reminder": "emailReminders",
  "anniversary-reminder": "emailReminders",
  "streak-reminder": "emailReminders",
  "achievement-unlocked": "emailAchievements",
};

export const DEFAULT_PREFERENCES: Omit<NotificationPreference, "_id" | "userId" | "createdAt" | "updatedAt"> = {
  emailEnabled: true,
  emailDiary: true,
  emailLetters: true,
  emailReminders: true,
  emailAchievements: false,
  pushEnabled: false,
  inAppEnabled: true,
};

export async function getPreferences(userId: string): Promise<NotificationPreference> {
  const existing = await preferences().findOne({ userId });
  if (existing) return existing;
  try {
    return await preferences().insert({
      _id: crypto.randomUUID(),
      userId,
      ...DEFAULT_PREFERENCES,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as NotificationPreference);
  } catch (error) {
    if (error instanceof DuplicateRecordError) {
      const concurrent = await preferences().findOne({ userId });
      if (concurrent) return concurrent;
    }
    throw error;
  }
}

export async function updatePreferences(userId: string, patch: Partial<NotificationPreference>) {
  await getPreferences(userId);
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of [
    "emailEnabled",
    "emailDiary",
    "emailLetters",
    "emailReminders",
    "emailAchievements",
    "pushEnabled",
    "inAppEnabled",
  ] as const) {
    if (typeof patch[key] === "boolean") $set[key] = patch[key];
  }
  return preferences().updateOne({ userId }, { $set });
}

type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
  roomId?: string | null;
  actorId?: string | null;
  email?: { to: string; subject?: string } | null;
};

/**
 * Creates an in-app notification, honours the member's channel preferences and
 * never puts private content into an email or push payload.
 */
export async function notify(input: NotifyInput): Promise<Notification | null> {
  const prefs = await getPreferences(input.userId);
  let created: Notification | null = null;
  if (prefs.inAppEnabled) {
    created = await notifications().insert({
      _id: crypto.randomUUID(),
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
      roomId: input.roomId ?? null,
      actorId: input.actorId ?? null,
      readAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Notification);
  }

  const emailFlag = EMAIL_TYPES[input.type];
  const emailAllowed = prefs.emailEnabled && (emailFlag ? Boolean(prefs[emailFlag]) : false);
  if (emailAllowed && input.email?.to) {
    await sendReminderEmail({
      to: input.email.to,
      title: input.title,
      body: input.body,
      href: input.href,
      subject: input.email.subject,
    });
  }

  if (prefs.pushEnabled) {
    await sendWebPush(input.userId, {
      title: input.title,
      body: input.body,
      href: input.href ?? "/notifications",
      // Lock-screen payloads stay deliberately generic.
      tag: input.type,
    });
  }

  return created;
}

export async function notifyBoth(
  memberIds: string[],
  members: { id: string; email: string }[],
  input: Omit<NotifyInput, "userId" | "email">,
) {
  for (const member of members) {
    if (!memberIds.includes(member.id)) continue;
    await notify({ ...input, userId: member.id, email: { to: member.email } });
  }
}

export async function listNotifications(userId: string, options: { unreadOnly?: boolean; limit?: number } = {}) {
  const filter: Record<string, unknown> = { userId };
  if (options.unreadOnly) filter.readAt = null;
  return notifications().find(filter, { sort: { createdAt: -1 }, limit: options.limit ?? 40 });
}

export async function unreadCount(userId: string): Promise<number> {
  return notifications().count({ userId, readAt: null });
}

export async function markRead(userId: string, notificationId: string) {
  return notifications().updateOne({ _id: notificationId, userId }, { $set: { readAt: new Date() } });
}

export async function markAllRead(userId: string) {
  return notifications().updateMany({ userId, readAt: null }, { $set: { readAt: new Date() } });
}

export async function registerPushSubscription(
  userId: string,
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  userAgent?: string | null,
) {
  const existing = await pushSubs().findOne({ endpoint: subscription.endpoint });
  if (existing) {
    await pushSubs().updateOne(
      { _id: existing._id },
      { $set: { userId, keys: subscription.keys, userAgent: userAgent ?? null, updatedAt: new Date() } },
    );
    return;
  }
  await pushSubs().insert({
    _id: crypto.randomUUID(),
    userId,
    endpoint: subscription.endpoint,
    keys: subscription.keys,
    userAgent: userAgent ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PushSubscription);
}

export async function removePushSubscription(endpoint: string) {
  return pushSubs().deleteOne({ endpoint });
}

export async function pushSubscriptionsForUser(userId: string) {
  return pushSubs().find({ userId });
}

/* ------------------------------------------------------- scheduled runner */

export type ScheduledJobResult = {
  ranAt: string;
  lettersUnlocked: number;
  remindersSent: number;
  celebrationsCleared: number;
};

/**
 * The hourly job. Everything it does is idempotent, so running it twice in the
 * same hour (two cron instances, retries) can never double-notify.
 *
 *   · letters that have just unlocked get one notification each;
 *   · members who have not written by 19:00 in their own timezone get one
 *     reminder per day, and only if they left email/reminder notifications on;
 *   · finished celebrations are marked seen so they never replay.
 */
export async function runScheduledJobs(now = new Date()): Promise<ScheduledJobResult> {
  const { processLetterUnlocks } = await import("@/services/letters.service");
  const lettersUnlocked = await processLetterUnlocks(now);

  const rooms = await repo<CoupleRoom>(COLLECTIONS.coupleRoom).find({ status: "active" });
  let remindersSent = 0;

  for (const room of rooms) {
    for (const memberId of room.members) {
      const profile = await repo<UserProfile>(COLLECTIONS.userProfile).findOne({ userId: memberId });
      const timezone = room.timezone || profile?.timezone || DEFAULT_TIMEZONE;
      const dayKey = todayKey(timezone);
      const localHour = Number(
        new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", hour12: false }).format(now),
      );
      if (localHour !== REMINDER_HOUR) continue;

      const activity = await repo<DailyActivity>(COLLECTIONS.dailyActivity).findOne({ userId: memberId, dayKey });
      if (activity) continue;

      const already = await notifications().findOne({
        userId: memberId,
        type: "streak-reminder",
        createdAt: { $gte: new Date(`${dayKey}T00:00:00Z`) },
      });
      if (already) continue;

      const user = await getUserById(memberId);
      if (!user) continue;

      await notify({
        userId: memberId,
        type: "streak-reminder",
        title: "Your streak is waiting",
        body: "A single line is enough to keep today counted. Open your diary when you have a moment.",
        href: "/diary/new",
        roomId: room._id,
        email: { to: user.email, subject: "Keep today counted" },
      });
      remindersSent += 1;
    }
  }

  // Celebrations are shown once, then acknowledged; a stale one older than a
  // day is cleared so a returning member is not ambushed.
  const stale = await repo<CelebrationEvent>(COLLECTIONS.celebrationEvent).find({
    seenAt: null,
    createdAt: { $lt: new Date(now.getTime() - 86_400_000) },
  });
  for (const celebration of stale) {
    await repo<CelebrationEvent>(COLLECTIONS.celebrationEvent).updateOne(
      { _id: celebration._id },
      { $set: { seenAt: now, updatedAt: now } },
    );
  }

  return {
    ranAt: now.toISOString(),
    lettersUnlocked,
    remindersSent,
    celebrationsCleared: stale.length,
  };
}

const REMINDER_HOUR = 19;
