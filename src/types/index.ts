/** Shared domain types. Every document stores `_id` as a string id so that
 * Better Auth ids, couple rooms and app records can be joined directly. */

export type Role = "user" | "admin";

export type BaseDoc = {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
};

/* ------------------------------------------------------------------ auth */

export type AuthUser = {
  /** Better Auth row id. Present as `id` (adapter shape); `_id` mirrors it in MongoDB. */
  id: string;
  _id?: string;
  createdAt: Date;
  updatedAt: Date;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: Role;
  suspended?: boolean;
  suspendedReason?: string | null;
  twoFactorEnabled?: boolean;
};

/* --------------------------------------------------------------- profile */

export type PrivacySettings = {
  showBirthday: boolean;
  showRelationshipStart: boolean;
  showStreaks: boolean;
  showMoodHistory: boolean;
  showAchievements: boolean;
};

export type UserProfile = BaseDoc & {
  userId: string;
  fullName: string;
  nickname?: string | null;
  dateOfBirth?: Date | null;
  timezone: string;
  bio?: string | null;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  partnerFullName?: string | null;
  partnerEmail?: string | null;
  partnerDateOfBirth?: Date | null;
  relationshipStartDate?: Date | null;
  anniversaryDate?: Date | null;
  relationshipNickname?: string | null;
  onboardingComplete: boolean;
  onboardingStep: number;
  privacy: PrivacySettings;
  featuredAchievement?: string | null;
  lastActiveAt?: Date | null;
};

/* --------------------------------------------------------------- couples */

export type CoupleRoom = BaseDoc & {
  roomCode: string;
  pairKey: string;
  members: string[]; // exactly two verified users
  status: "active" | "disconnected";
  timezone: string;
  createdBy: string;
  connectedAt: Date;
  disconnectedAt?: Date | null;
  disconnectedBy?: string | null;
  relationshipStartDate?: Date | null;
  anniversaryDate?: Date | null;
  relationshipNickname?: string | null;
};

export type InvitationStatus = "pending" | "accepted" | "rejected" | "cancelled" | "expired";

export type PartnerInvitation = BaseDoc & {
  fromUserId: string;
  toUserId?: string | null;
  toEmail: string;
  status: InvitationStatus;
  message?: string | null;
  token: string;
  respondedAt?: Date | null;
};

/* ----------------------------------------------------------------- diary */

export type Attachment = {
  kind: "image" | "video" | "audio";
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  duration?: number;
  title?: string;
  mimeType?: string;
  size?: number;
};

export type Mood =
  | "happy"
  | "excited"
  | "loved"
  | "calm"
  | "sad"
  | "stressed"
  | "angry"
  | "tired"
  | "missing-you";

export type Visibility = "private" | "shared";

export type DiaryEntry = BaseDoc & {
  roomId: string;
  authorId: string;
  title: string;
  content: string; // sanitized HTML
  plainText: string;
  mood?: Mood | null;
  tags: string[];
  visibility: Visibility;
  status: "draft" | "published";
  isFavorite: boolean;
  dayKey: string; // YYYY-MM-DD in the author's timezone
  publishedAt?: Date | null;
  attachments: Attachment[];
  wordCount: number;
  updatedCount: number;
};

export type DiaryReaction = BaseDoc & {
  entryId: string;
  roomId: string;
  userId: string;
  emoji: string;
};

export type DiaryComment = BaseDoc & {
  entryId: string;
  roomId: string;
  userId: string;
  body: string;
};

/* --------------------------------------------------------------- memories */

export type MemoryCategory =
  | "first-meeting"
  | "first-date"
  | "travel"
  | "birthday"
  | "anniversary"
  | "surprise"
  | "special-moment"
  | "everyday";

export type Memory = BaseDoc & {
  roomId: string;
  createdBy: string;
  title: string;
  description?: string | null;
  date: Date;
  location?: string | null;
  mood?: Mood | null;
  category: MemoryCategory;
  isFavorite: boolean;
  media: Attachment[];
  albumId?: string | null;
};

export type Album = BaseDoc & {
  roomId: string;
  title: string;
  description?: string | null;
  coverUrl?: string | null;
  createdBy: string;
};

export type MediaAsset = BaseDoc & {
  roomId: string;
  ownerId: string;
  url: string;
  publicId: string;
  kind: "image" | "video" | "audio";
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  provider: "cloudinary" | "local";
};

/* ---------------------------------------------------------------- streaks */

export type DailyActivity = BaseDoc & {
  roomId?: string | null;
  userId: string;
  dayKey: string;
  entryCount: number;
  firstPublishedAt: Date;
  timezone: string;
};

export type Streak = BaseDoc & {
  userId: string;
  roomId?: string | null;
  current: number;
  longest: number;
  lastDayKey?: string | null;
  totalWritingDays: number;
  totalPublished: number;
};

export type CoupleStreak = BaseDoc & {
  roomId: string;
  current: number;
  longest: number;
  lastBothDayKey?: string | null;
  totalSharedDays: number;
};

export type CelebrationEvent = BaseDoc & {
  userId: string;
  type: "streak-milestone" | "achievement";
  celebrationKey: string;
  title: string;
  message: string;
  badgeIcon?: string;
  rarity?: Rarity;
  milestone?: number;
  seenAt?: Date | null;
};

/* ----------------------------------------------------------- achievements */

export type Rarity = "common" | "rare" | "epic" | "legendary";

export type AchievementCategory =
  | "streak"
  | "diary"
  | "relationship"
  | "memory"
  | "letters"
  | "questions"
  | "bucket-list"
  | "consistency";

export type AchievementConditionType =
  | "diary-count"
  | "streak-current"
  | "streak-longest"
  | "memory-count"
  | "letter-count"
  | "question-count"
  | "bucket-completed"
  | "couple-streak"
  | "perfect-month"
  | "days-together"
  | "anniversary"
  | "mood-count"
  | "affection-count";

export type Achievement = BaseDoc & {
  code: string;
  name: string;
  description: string;
  category: AchievementCategory;
  icon: string;
  rarity: Rarity;
  conditionType: AchievementConditionType;
  threshold: number;
  message?: string | null;
  enabled: boolean;
  sortOrder: number;
  isMilestone: boolean;
};

export type UserAchievement = BaseDoc & {
  userId: string;
  code: string;
  roomId?: string | null;
  unlockedAt: Date;
  progress: number;
};

/* ---------------------------------------------------------------- letters */

export type LoveLetter = BaseDoc & {
  roomId: string;
  fromUserId: string;
  toUserId: string;
  title: string;
  content: string;
  unlockAt: Date;
  attachments: Attachment[];
  template?: string | null;
  openedAt?: Date | null;
  unlockedNotifiedAt?: Date | null;
  kind: "future" | "open-when";
  openWhenCategory?: string | null;
};

export type MoodEntry = BaseDoc & {
  roomId: string;
  userId: string;
  dayKey: string;
  mood: Mood;
  note?: string | null;
  visibility: Visibility;
};

/* --------------------------------------------------------- daily question */

export type DailyQuestion = BaseDoc & {
  question: string;
  category: string;
  active: boolean;
  scheduledDate?: Date | null;
};

export type QuestionAnswer = BaseDoc & {
  questionId: string;
  roomId: string;
  userId: string;
  dayKey: string;
  answer: string;
};

/* -------------------------------------------------------------- bucket etc */

export type BucketListItem = BaseDoc & {
  roomId: string;
  createdBy: string;
  title: string;
  description?: string | null;
  category: string;
  priority: "low" | "medium" | "high";
  targetDate?: Date | null;
  completed: boolean;
  completedAt?: Date | null;
  completedBy?: string | null;
  photoUrl?: string | null;
};

export type SpecialEvent = BaseDoc & {
  roomId: string;
  createdBy: string;
  title: string;
  description?: string | null;
  date: Date;
  type: "birthday" | "anniversary" | "milestone" | "date" | "trip" | "custom";
  recurring: "none" | "yearly";
  reminderDays: number[];
};

export type VoiceMemory = BaseDoc & {
  roomId: string;
  userId: string;
  title: string;
  url: string;
  publicId: string;
  duration: number;
  diaryEntryId?: string | null;
  memoryId?: string | null;
  transcript?: string | null;
};

export type AffectionType =
  | "hug"
  | "kiss"
  | "love"
  | "thinking"
  | "missing"
  | "good-morning"
  | "good-night";

export type AffectionEvent = BaseDoc & {
  roomId: string;
  fromUserId: string;
  toUserId: string;
  type: AffectionType;
  message?: string | null;
  seenAt?: Date | null;
};

/* ----------------------------------------------------------- notifications */

export type NotificationType =
  | "partner-invitation"
  | "connection-accepted"
  | "new-shared-diary"
  | "diary-reaction"
  | "diary-comment"
  | "new-memory"
  | "letter-unlocked"
  | "birthday-reminder"
  | "anniversary-reminder"
  | "streak-reminder"
  | "achievement-unlocked"
  | "daily-question"
  | "affection"
  | "announcement"
  | "system";

export type Notification = BaseDoc & {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string | null;
  readAt?: Date | null;
  roomId?: string | null;
  actorId?: string | null;
};

export type NotificationPreference = BaseDoc & {
  userId: string;
  emailEnabled: boolean;
  emailDiary: boolean;
  emailLetters: boolean;
  emailReminders: boolean;
  emailAchievements: boolean;
  pushEnabled: boolean;
  inAppEnabled: boolean;
};

export type PushSubscription = BaseDoc & {
  userId: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string | null;
};

/* ------------------------------------------------------------------ admin */

export type SupportTicket = BaseDoc & {
  userId: string;
  subject: string;
  category: string;
  message: string;
  status: "open" | "in-progress" | "resolved";
  priority: "low" | "normal" | "high";
  adminNote?: string | null;
};

export type Announcement = BaseDoc & {
  title: string;
  body: string;
  level: "info" | "success" | "warning";
  active: boolean;
  startsAt?: Date | null;
  endsAt?: Date | null;
  createdBy: string;
};

export type AdminAuditLog = BaseDoc & {
  adminId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  meta?: Record<string, unknown> | null;
  ip?: string | null;
};

export type AppSettings = BaseDoc & {
  key: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  registrationsOpen: boolean;
  features: Record<string, boolean>;
  announcementBanner?: string | null;
};

export type AccountDeletionRequest = BaseDoc & {
  userId: string;
  email: string;
  reason?: string | null;
  status: "pending" | "processed";
  processedAt?: Date | null;
};

/* ---------------------------------------------------------------- helpers */

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  image?: string | null;
};

export type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export type CelebrationSeen = { key: string; seenAt: Date };
