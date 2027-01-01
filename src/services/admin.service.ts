import { COLLECTIONS, backendName, repo } from "@/lib/db";
import { shiftDayKey, toDayKey, todayKey } from "@/lib/dates";
import { isMailConfigured } from "@/lib/mail";
import { isPushConfigured } from "@/lib/push";
import { isCloudinaryConfigured } from "@/services/media.service";
import { getUserById, getProfile } from "@/services/profiles.service";
import { findRoomAnomalies } from "@/services/couple.service";
import type {
  Achievement,
  AdminAuditLog,
  Announcement,
  AppSettings,
  AuthUser,
  CoupleRoom,
  DailyActivity,
  DailyQuestion,
  DiaryEntry,
  Memory,
  PartnerInvitation,
  SupportTicket,
  UserAchievement,
  UserProfile,
} from "@/types";

const users = () => repo<AuthUser>(COLLECTIONS.user);
const profiles = () => repo<UserProfile>(COLLECTIONS.userProfile);
const rooms = () => repo<CoupleRoom>(COLLECTIONS.coupleRoom);
const invitations = () => repo<PartnerInvitation>(COLLECTIONS.partnerInvitation);
const diaries = () => repo<DiaryEntry>(COLLECTIONS.diaryEntry);
const memories = () => repo<Memory>(COLLECTIONS.memory);
const unlocked = () => repo<UserAchievement>(COLLECTIONS.userAchievement);
const activities = () => repo<DailyActivity>(COLLECTIONS.dailyActivity);
const auditLogs = () => repo<AdminAuditLog>(COLLECTIONS.adminAuditLog);
const tickets = () => repo<SupportTicket>(COLLECTIONS.supportTicket);
const announcements = () => repo<Announcement>(COLLECTIONS.announcement);
const questions = () => repo<DailyQuestion>(COLLECTIONS.dailyQuestion);
const achievements = () => repo<Achievement>(COLLECTIONS.achievement);

/**
 * Operational metrics only. Admin analytics never read diary bodies, letters,
 * moods or media — the queries below only count documents.
 */
export async function dashboardStats() {
  const now = new Date();
  const today = todayKey();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);

  const [
    totalUsers,
    verifiedUsers,
    suspendedUsers,
    totalRooms,
    activeRooms,
    pendingInvitations,
    diaryCount,
    memoryCount,
    achievementCount,
    newToday,
    newThisMonth,
    activeThisWeek,
    deletedPending,
    openTickets,
  ] = await Promise.all([
    users().count({}),
    users().count({ emailVerified: true }),
    users().count({ suspended: true }),
    rooms().count({}),
    rooms().count({ status: "active" }),
    invitations().count({ status: "pending" }),
    diaries().count({ status: "published" }),
    memories().count({}),
    unlocked().count({}),
    users().count({ createdAt: { $gte: new Date(`${today}T00:00:00Z`) } }),
    users().count({ createdAt: { $gte: monthStart } }),
    profiles().count({ lastActiveAt: { $gte: weekAgo } }),
    repo(COLLECTIONS.accountDeletionRequest).count({ status: "pending" }),
    tickets().count({ status: { $ne: "resolved" } }),
  ]);

  return {
    totalUsers,
    verifiedUsers,
    unverifiedUsers: totalUsers - verifiedUsers,
    suspendedUsers,
    totalRooms,
    activeRooms,
    pendingInvitations,
    diaryCount,
    memoryCount,
    achievementCount,
    newToday,
    newThisMonth,
    activeThisWeek,
    deletedPending,
    openTickets,
  };
}

export async function growthSeries(months = 6) {
  const now = new Date();
  const series: Array<{ monthKey: string; label: string; users: number; couples: number; diaries: number }> = [];
  for (let index = months - 1; index >= 0; index -= 1) {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index + 1, 1));
    const monthKey = start.toISOString().slice(0, 7);
    const [userCount, coupleCount, diaryCount] = await Promise.all([
      users().count({ createdAt: { $gte: start, $lt: end } }),
      rooms().count({ connectedAt: { $gte: start, $lt: end } }),
      diaries().count({ publishedAt: { $gte: start, $lt: end } }),
    ]);
    series.push({
      monthKey,
      label: start.toLocaleString("en-GB", { month: "short" }),
      users: userCount,
      couples: coupleCount,
      diaries: diaryCount,
    });
  }
  return series;
}

export async function activitySeries(days = 14) {
  const today = todayKey();
  const from = shiftDayKey(today, -(days - 1));
  const rows = await activities().find({ dayKey: { $gte: from } });
  const byDay = new Map<string, number>();
  for (const row of rows) byDay.set(row.dayKey, (byDay.get(row.dayKey) ?? 0) + 1);
  return Array.from({ length: days }, (_, index) => {
    const dayKey = shiftDayKey(from, index);
    return { dayKey, label: dayKey.slice(5), writers: byDay.get(dayKey) ?? 0 };
  });
}

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  suspended: boolean;
  role: string;
  createdAt: Date;
  lastActiveAt: Date | null;
  coupleStatus: "connected" | "waiting";
  diaryCount: number;
};

export async function listUsers(options: {
  query?: string;
  page?: number;
  pageSize?: number;
  filter?: "all" | "verified" | "unverified" | "suspended" | "connected";
}): Promise<{ items: AdminUserRow[]; total: number; page: number; totalPages: number }> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, options.pageSize ?? 20));
  const filter: Record<string, unknown> = {};
  if (options.filter === "verified") filter.emailVerified = true;
  if (options.filter === "unverified") filter.emailVerified = { $ne: true };
  if (options.filter === "suspended") filter.suspended = true;
  if (options.query?.trim()) {
    const term = options.query.trim().slice(0, 60);
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { email: { $regex: term, $options: "i" } },
    ];
  }

  const [total, rows] = await Promise.all([
    users().count(filter),
    users().find(filter, { sort: { createdAt: -1 }, skip: (page - 1) * pageSize, limit: pageSize }),
  ]);

  const items: AdminUserRow[] = [];
  for (const user of rows) {
    const [profile, room, diaryCount] = await Promise.all([
      getProfile(user.id ?? user._id ?? ""),
      rooms().findOne({ members: user.id ?? user._id, status: "active" }),
      diaries().count({ authorId: user.id ?? user._id, status: "published" }),
    ]);
    items.push({
      id: user.id ?? user._id ?? "",
      name: user.name,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      suspended: Boolean(user.suspended),
      role: user.role ?? "user",
      createdAt: user.createdAt,
      lastActiveAt: profile?.lastActiveAt ?? null,
      coupleStatus: room ? "connected" : "waiting",
      diaryCount,
    });
  }

  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Basic account metadata only — never diary, letter, mood or media content. */
export async function adminUserDetail(userId: string) {
  const user = await getUserById(userId);
  if (!user) return null;
  const [profile, room, diaryCount, memoryCount, achievements] = await Promise.all([
    getProfile(userId),
    rooms().findOne({ members: userId, status: "active" }),
    diaries().count({ authorId: userId }),
    memories().count({ createdBy: userId }),
    unlocked().count({ userId }),
  ]);
  const partner = room ? room.members.find((member) => member !== userId) : null;
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      suspended: Boolean(user.suspended),
      suspendedReason: user.suspendedReason ?? null,
      role: user.role ?? "user",
      createdAt: user.createdAt,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
    },
    profileMeta: profile
      ? {
          timezone: profile.timezone,
          onboardingComplete: profile.onboardingComplete,
          lastActiveAt: profile.lastActiveAt ?? null,
        }
      : null,
    room: room ? { id: room._id, roomCode: room.roomCode, connectedAt: room.connectedAt, partnerId: partner } : null,
    counts: { diaries: diaryCount, memories: memoryCount, achievements },
  };
}

export async function setUserSuspended(adminId: string, userId: string, suspended: boolean, reason?: string) {
  const updated = await users().updateOne(
    { $or: [{ id: userId }, { _id: userId }] },
    {
      $set: {
        suspended,
        suspendedReason: suspended ? (reason ?? "Policy violation") : null,
        updatedAt: new Date(),
      },
    },
  );
  if (suspended) {
    // Revoke every session so a suspended account cannot keep browsing.
    await repo(COLLECTIONS.session).deleteMany({ userId });
  }
  await writeAudit(adminId, suspended ? "user.suspend" : "user.reactivate", "user", userId, { reason });
  return updated;
}

export async function revokeUserSessions(adminId: string, userId: string) {
  const removed = await repo(COLLECTIONS.session).deleteMany({ userId });
  await writeAudit(adminId, "user.revoke-sessions", "user", userId, { removed });
  return removed;
}

export async function setUserRole(adminId: string, userId: string, role: "user" | "admin") {
  const updated = await users().updateOne(
    { $or: [{ id: userId }, { _id: userId }] },
    { $set: { role, updatedAt: new Date() } },
  );
  await writeAudit(adminId, "user.role", "user", userId, { role });
  return updated;
}

export async function adminCouples(page = 1) {
  const pageSize = 20;
  const [total, roomsList] = await Promise.all([
    rooms().count({}),
    rooms().find({}, { sort: { createdAt: -1 }, skip: (page - 1) * pageSize, limit: pageSize }),
  ]);
  const items = [];
  for (const room of roomsList) {
    const members = [];
    for (const memberId of room.members) {
      const user = await getUserById(memberId);
      members.push({ id: memberId, name: user?.name ?? "Unknown", email: user?.email ?? "—" });
    }
    const entries = await diaries().count({ roomId: room._id, status: "published" });
    items.push({ ...room, membersResolved: members, entryCount: entries });
  }
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function adminInvitations(page = 1) {
  const pageSize = 20;
  const [total, rows] = await Promise.all([
    invitations().count({}),
    invitations().find({}, { sort: { createdAt: -1 }, skip: (page - 1) * pageSize, limit: pageSize }),
  ]);
  const items = [];
  for (const invitation of rows) {
    const from = await getUserById(invitation.fromUserId);
    items.push({
      ...invitation,
      toEmailMasked: maskEmail(invitation.toEmail),
      fromName: from?.name ?? "Unknown",
    });
  }
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "hidden";
  const visible = local.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export async function roomHealth() {
  const anomalies = await findRoomAnomalies();
  return {
    ...anomalies,
    healthy:
      anomalies.duplicatePairs.length === 0 &&
      anomalies.membersWithMultipleRooms.length === 0 &&
      anomalies.roomsWithWrongSize.length === 0,
  };
}

export async function writeAudit(
  adminId: string,
  action: string,
  targetType: string,
  targetId?: string | null,
  meta?: Record<string, unknown>,
  ip?: string | null,
) {
  return auditLogs().insert({
    _id: crypto.randomUUID(),
    adminId,
    action,
    targetType,
    targetId: targetId ?? null,
    meta: meta ?? null,
    ip: ip ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as AdminAuditLog);
}

export async function listAuditLogs(limit = 100) {
  const rows = await auditLogs().find({}, { sort: { createdAt: -1 }, limit });
  const adminIds = [...new Set(rows.map((row) => row.adminId))];
  const admins = await Promise.all(adminIds.map((id) => getUserById(id)));
  const nameById = new Map(admins.filter(Boolean).map((admin) => [admin!.id, admin!.name]));
  return rows.map((row) => ({ ...row, adminName: nameById.get(row.adminId) ?? "Unknown admin" }));
}

export async function listTickets() {
  const rows = await tickets().find({}, { sort: { createdAt: -1 }, limit: 100 });
  return rows;
}

export async function updateTicket(adminId: string, ticketId: string, status: SupportTicket["status"], adminNote?: string) {
  const updated = await tickets().updateOne(
    { _id: ticketId },
    { $set: { status, adminNote: adminNote ?? null, updatedAt: new Date() } },
  );
  await writeAudit(adminId, "ticket.update", "supportTicket", ticketId, { status });
  return updated;
}

export async function createSupportTicket(input: { userId: string; subject: string; category: string; message: string }) {
  return tickets().insert({
    _id: crypto.randomUUID(),
    userId: input.userId,
    subject: input.subject.slice(0, 140),
    category: input.category.slice(0, 40),
    message: input.message.slice(0, 2000),
    status: "open",
    priority: "normal",
    adminNote: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as SupportTicket);
}

export async function listAnnouncements(activeOnly = false) {
  const filter = activeOnly ? { active: true } : {};
  return announcements().find(filter, { sort: { createdAt: -1 }, limit: 50 });
}

export async function upsertAnnouncement(
  adminId: string,
  payload: Partial<Announcement> & { title: string; body: string; level: Announcement["level"]; active: boolean },
) {
  if (payload._id) {
    const updated = await announcements().updateOne(
      { _id: payload._id },
      { $set: { ...payload, updatedAt: new Date() } },
    );
    await writeAudit(adminId, "announcement.update", "announcement", payload._id, { title: payload.title });
    return updated;
  }
  const created = await announcements().insert({
    _id: crypto.randomUUID(),
    title: payload.title,
    body: payload.body,
    level: payload.level,
    active: payload.active,
    startsAt: payload.startsAt ?? null,
    endsAt: payload.endsAt ?? null,
    createdBy: adminId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Announcement);
  await writeAudit(adminId, "announcement.create", "announcement", created._id, { title: created.title });
  return created;
}

export async function adminQuestions() {
  return questions().find({}, { sort: { createdAt: -1 }, limit: 300 });
}

export async function upsertQuestion(
  adminId: string,
  payload: { id?: string; question: string; category: string; active: boolean; scheduledDate?: Date | null },
) {
  if (payload.id) {
    const updated = await questions().updateOne(
      { _id: payload.id },
      {
        $set: {
          question: payload.question,
          category: payload.category,
          active: payload.active,
          scheduledDate: payload.scheduledDate ?? null,
          updatedAt: new Date(),
        },
      },
    );
    await writeAudit(adminId, "question.update", "dailyQuestion", payload.id, { question: payload.question });
    return updated;
  }
  const created = await questions().insert({
    _id: crypto.randomUUID(),
    question: payload.question,
    category: payload.category,
    active: payload.active,
    scheduledDate: payload.scheduledDate ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as DailyQuestion);
  await writeAudit(adminId, "question.create", "dailyQuestion", created._id, { question: created.question });
  return created;
}

export async function adminAchievements() {
  return achievements().find({}, { sort: { sortOrder: 1, name: 1 } });
}

export async function upsertAchievement(adminId: string, payload: Partial<Achievement> & { code: string; name: string }) {
  const existing = payload.code ? await achievements().findOne({ code: payload.code }) : null;
  if (existing) {
    const updated = await achievements().updateOne({ _id: existing._id }, { $set: { ...payload, updatedAt: new Date() } });
    await writeAudit(adminId, "achievement.update", "achievement", existing._id, { code: payload.code });
    return updated;
  }
  const created = await achievements().insert({
    _id: crypto.randomUUID(),
    enabled: true,
    sortOrder: payload.sortOrder ?? 100,
    isMilestone: payload.isMilestone ?? false,
    message: payload.message ?? null,
    ...payload,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Achievement);
  await writeAudit(adminId, "achievement.create", "achievement", created._id, { code: created.code });
  return created;
}

export async function systemHealth(settings: AppSettings) {
  const [sessionCount, userCount, roomCount] = await Promise.all([
    repo(COLLECTIONS.session).count({}),
    users().count({}),
    rooms().count({}),
  ]);
  return {
    backend: backendName(),
    database: backendName() === "mongodb" ? "MongoDB Atlas" : "Persistent local store (development)",
    mail: isMailConfigured() ? "Resend" : "Outbox (development)",
    media: isCloudinaryConfigured() ? "Cloudinary" : "Local authenticated storage",
    push: isPushConfigured() ? "Web Push configured" : "Web Push not configured",
    sessionCount,
    userCount,
    roomCount,
    maintenanceMode: settings.maintenanceMode,
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    checkedAt: new Date(),
  };
}

export async function pendingDeletionRequests() {
  return repo(COLLECTIONS.accountDeletionRequest).find({ status: "pending" }, { sort: { createdAt: -1 } });
}

export async function recentSignups(limit = 6) {
  return users().find({}, { sort: { createdAt: -1 }, limit });
}

export function dayKeyOf(date: Date) {
  return toDayKey(date);
}

export async function adminUserOptions() {
  const rows = await profiles().find({}, { limit: 200 });
  return rows.map((profile) => ({ userId: profile.userId, name: profile.fullName }));
}
