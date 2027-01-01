import { defineModel, type FieldSpec } from "./define";

/**
 * Model registry. One schema per collection, grouped by domain for
 * readability. Field lists mirror `src/types/index.ts` exactly.
 */

const privacy: FieldSpec = {
  type: "object",
  fields: {
    showBirthday: { type: "boolean", default: true },
    showRelationshipStart: { type: "boolean", default: true },
    showStreaks: { type: "boolean", default: true },
    showMoodHistory: { type: "boolean", default: true },
    showAchievements: { type: "boolean", default: true },
  },
};

const media: FieldSpec = {
  type: "array",
  of: {
    type: "object",
    fields: {
      kind: { type: "string", enum: ["image", "video", "audio"], required: true },
      url: { type: "string", required: true },
      publicId: "string",
      width: "number",
      height: "number",
      duration: "number",
      title: "string",
      mimeType: "string",
      size: "number",
    },
  },
};

/* ------------------------------------------------------------------ user */

export const UserProfileModel = defineModel(
  "userProfile",
  {
    userId: { type: "string", required: true },
    fullName: "string",
    nickname: "string",
    dateOfBirth: "date",
    timezone: { type: "string", required: true },
    bio: "string",
    avatarUrl: "string",
    coverUrl: "string",
    partnerFullName: "string",
    partnerEmail: "string",
    partnerDateOfBirth: "date",
    relationshipStartDate: "date",
    anniversaryDate: "date",
    relationshipNickname: "string",
    onboardingComplete: { type: "boolean", default: false },
    onboardingStep: { type: "number", default: 0 },
    privacy,
    featuredAchievement: "string",
    lastActiveAt: "date",
  },
  { indexes: [[{ userId: 1 }, { unique: true, name: "uniq_profile_user" }]] },
);

/* --------------------------------------------------------------- couples */

export const CoupleRoomModel = defineModel(
  "coupleRoom",
  {
    roomCode: { type: "string", required: true },
    pairKey: { type: "string", required: true },
    members: { type: "array", of: "string" },
    status: { type: "string", enum: ["active", "disconnected"], default: "active" },
    timezone: "string",
    createdBy: "string",
    connectedAt: "date",
    disconnectedAt: "date",
    disconnectedBy: "string",
    relationshipStartDate: "date",
    anniversaryDate: "date",
    relationshipNickname: "string",
  },
  {
    indexes: [
      [{ roomCode: 1 }, { unique: true, name: "uniq_room_code" }],
      [{ pairKey: 1 }, { unique: true, name: "uniq_room_pair" }],
      { members: 1, status: 1 },
    ],
  },
);

export const PartnerInvitationModel = defineModel(
  "partnerInvitation",
  {
    fromUserId: { type: "string", required: true, index: true },
    toUserId: "string",
    toEmail: { type: "string", required: true, index: true },
    status: {
      type: "string",
      enum: ["pending", "accepted", "rejected", "cancelled", "expired"],
      default: "pending",
    },
    message: "string",
    token: { type: "string", required: true },
    respondedAt: "date",
  },
  { indexes: [[{ token: 1 }, { unique: true, name: "uniq_invitation_token" }], { fromUserId: 1, status: 1 }] },
);

/* ----------------------------------------------------------------- diary */

export const DiaryEntryModel = defineModel(
  "diaryEntry",
  {
    roomId: { type: "string", required: true },
    authorId: { type: "string", required: true },
    title: "string",
    content: "string",
    plainText: "string",
    mood: "string",
    tags: "string[]",
    visibility: { type: "string", enum: ["private", "shared"], default: "private" },
    status: { type: "string", enum: ["draft", "published"], default: "draft" },
    isFavorite: { type: "boolean", default: false },
    dayKey: { type: "string", required: true },
    publishedAt: "date",
    attachments: media,
    wordCount: "number",
    updatedCount: "number",
  },
  {
    indexes: [
      { roomId: 1, status: 1, publishedAt: -1 },
      { authorId: 1, dayKey: 1 },
      { roomId: 1, visibility: 1 },
      { roomId: 1, dayKey: 1 },
    ],
  },
);

export const DiaryReactionModel = defineModel(
  "diaryReaction",
  {
    entryId: { type: "string", required: true },
    roomId: "string",
    userId: { type: "string", required: true },
    emoji: "string",
  },
  { indexes: [[{ entryId: 1, userId: 1 }, { unique: true, name: "uniq_reaction_entry_user" }]] },
);

export const DiaryCommentModel = defineModel("diaryComment", {
  entryId: { type: "string", required: true, index: true },
  roomId: "string",
  userId: "string",
  body: "string",
});

/* -------------------------------------------------------------- memories */

export const MemoryModel = defineModel(
  "memory",
  {
    roomId: { type: "string", required: true },
    createdBy: "string",
    title: "string",
    description: "string",
    date: { type: "date", required: true },
    location: "string",
    mood: "string",
    category: "string",
    isFavorite: { type: "boolean", default: false },
    media,
    albumId: "string",
  },
  { indexes: [{ roomId: 1, date: -1 }, { roomId: 1, albumId: 1 }] },
);

export const AlbumModel = defineModel("album", {
  roomId: { type: "string", required: true, index: true },
  title: "string",
  description: "string",
  coverUrl: "string",
  createdBy: "string",
});

export const MediaAssetModel = defineModel("mediaAsset", {
  roomId: { type: "string", required: true, index: true },
  ownerId: "string",
  url: "string",
  publicId: "string",
  kind: "string",
  mimeType: "string",
  size: "number",
  width: "number",
  height: "number",
  duration: "number",
  provider: { type: "string", enum: ["cloudinary", "local"] },
});

export const VoiceMemoryModel = defineModel("voiceMemory", {
  roomId: { type: "string", required: true, index: true },
  userId: "string",
  title: "string",
  url: "string",
  publicId: "string",
  duration: "number",
  diaryEntryId: "string",
  memoryId: "string",
  transcript: "string",
});

/* --------------------------------------------------------------- streaks */

export const DailyActivityModel = defineModel(
  "dailyActivity",
  {
    roomId: "string",
    userId: { type: "string", required: true },
    dayKey: { type: "string", required: true },
    entryCount: { type: "number", default: 0 },
    firstPublishedAt: "date",
    timezone: "string",
  },
  {
    indexes: [
      [{ userId: 1, dayKey: 1 }, { unique: true, name: "uniq_activity_user_day" }],
      { roomId: 1, dayKey: 1 },
    ],
  },
);

export const StreakModel = defineModel(
  "streak",
  {
    userId: { type: "string", required: true },
    roomId: "string",
    current: { type: "number", default: 0 },
    longest: { type: "number", default: 0 },
    lastDayKey: "string",
    totalWritingDays: { type: "number", default: 0 },
    totalPublished: { type: "number", default: 0 },
  },
  { indexes: [[{ userId: 1 }, { unique: true, name: "uniq_streak_user" }]] },
);

export const CoupleStreakModel = defineModel(
  "coupleStreak",
  {
    roomId: { type: "string", required: true },
    current: { type: "number", default: 0 },
    longest: { type: "number", default: 0 },
    lastBothDayKey: "string",
    totalSharedDays: { type: "number", default: 0 },
  },
  { indexes: [[{ roomId: 1 }, { unique: true, name: "uniq_couple_streak_room" }]] },
);

export const CelebrationEventModel = defineModel(
  "celebrationEvent",
  {
    userId: { type: "string", required: true },
    type: { type: "string", enum: ["streak-milestone", "achievement"] },
    celebrationKey: { type: "string", required: true },
    title: "string",
    message: "string",
    badgeIcon: "string",
    rarity: "string",
    milestone: "number",
    seenAt: "date",
  },
  { indexes: [[{ userId: 1, celebrationKey: 1 }, { unique: true, name: "uniq_celebration" }]] },
);

/* ---------------------------------------------------------- achievements */

export const AchievementModel = defineModel(
  "achievement",
  {
    code: { type: "string", required: true },
    name: "string",
    description: "string",
    category: "string",
    icon: "string",
    rarity: { type: "string", enum: ["common", "rare", "epic", "legendary"] },
    conditionType: "string",
    threshold: "number",
    message: "string",
    enabled: { type: "boolean", default: true },
    sortOrder: "number",
    isMilestone: { type: "boolean", default: false },
  },
  { indexes: [[{ code: 1 }, { unique: true, name: "uniq_achievement_code" }]] },
);

export const UserAchievementModel = defineModel(
  "userAchievement",
  {
    userId: { type: "string", required: true },
    code: { type: "string", required: true },
    roomId: "string",
    unlockedAt: "date",
    progress: "number",
  },
  { indexes: [[{ userId: 1, code: 1 }, { unique: true, name: "uniq_user_achievement" }], { userId: 1, unlockedAt: -1 }] },
);

/* --------------------------------------------------------------- letters */

export const LoveLetterModel = defineModel(
  "loveLetter",
  {
    roomId: { type: "string", required: true },
    fromUserId: { type: "string", required: true },
    toUserId: { type: "string", required: true },
    title: "string",
    content: "string",
    unlockAt: { type: "date", required: true },
    attachments: media,
    template: "string",
    openedAt: "date",
    unlockedNotifiedAt: "date",
    kind: { type: "string", enum: ["future", "open-when"], default: "future" },
    openWhenCategory: "string",
  },
  { indexes: [{ roomId: 1, unlockAt: 1 }, { toUserId: 1, unlockAt: 1 }, { roomId: 1, kind: 1 }] },
);

export const MoodEntryModel = defineModel(
  "moodEntry",
  {
    roomId: { type: "string", required: true },
    userId: { type: "string", required: true },
    dayKey: { type: "string", required: true },
    mood: "string",
    note: "string",
    visibility: { type: "string", enum: ["private", "shared"], default: "shared" },
  },
  {
    indexes: [
      [{ userId: 1, dayKey: 1 }, { unique: true, name: "uniq_mood_user_day" }],
      { roomId: 1, dayKey: 1 },
    ],
  },
);

/* --------------------------------------------------------------- answers */

export const DailyQuestionModel = defineModel("dailyQuestion", {
  question: { type: "string", required: true },
  category: "string",
  active: { type: "boolean", default: true },
  scheduledDate: "date",
});

export const QuestionAnswerModel = defineModel(
  "questionAnswer",
  {
    questionId: { type: "string", required: true },
    roomId: "string",
    userId: { type: "string", required: true },
    dayKey: { type: "string", required: true },
    answer: "string",
  },
  { indexes: [[{ userId: 1, questionId: 1, dayKey: 1 }, { unique: true, name: "uniq_answer" }]] },
);

/* --------------------------------------------------------------- shared */

export const BucketListItemModel = defineModel("bucketListItem", {
  roomId: { type: "string", required: true, index: true },
  createdBy: "string",
  title: "string",
  description: "string",
  category: "string",
  priority: { type: "string", enum: ["low", "medium", "high"] },
  targetDate: "date",
  completed: { type: "boolean", default: false },
  completedAt: "date",
  completedBy: "string",
  photoUrl: "string",
});

export const SpecialEventModel = defineModel(
  "specialEvent",
  {
    roomId: { type: "string", required: true },
    createdBy: "string",
    title: "string",
    description: "string",
    date: { type: "date", required: true },
    type: "string",
    recurring: { type: "string", enum: ["none", "yearly"], default: "none" },
    reminderDays: "number[]",
  },
  { indexes: [{ roomId: 1, date: 1 }] },
);

export const AffectionEventModel = defineModel(
  "affectionEvent",
  {
    roomId: { type: "string", required: true },
    fromUserId: "string",
    toUserId: { type: "string", index: true },
    type: "string",
    message: "string",
    seenAt: "date",
  },
  { indexes: [{ roomId: 1, createdAt: -1 }] },
);

/* --------------------------------------------------------- notifications */

export const NotificationModel = defineModel(
  "notification",
  {
    userId: { type: "string", required: true },
    type: "string",
    title: "string",
    body: "string",
    href: "string",
    roomId: "string",
    actorId: "string",
    readAt: "date",
  },
  { indexes: [{ userId: 1, createdAt: -1 }, { userId: 1, readAt: 1 }] },
);

export const NotificationPreferenceModel = defineModel(
  "notificationPreference",
  {
    userId: { type: "string", required: true },
    emailEnabled: { type: "boolean", default: true },
    emailDiary: { type: "boolean", default: true },
    emailLetters: { type: "boolean", default: true },
    emailReminders: { type: "boolean", default: true },
    emailAchievements: { type: "boolean", default: false },
    pushEnabled: { type: "boolean", default: false },
    inAppEnabled: { type: "boolean", default: true },
  },
  { indexes: [[{ userId: 1 }, { unique: true, name: "uniq_notification_pref_user" }]] },
);

export const PushSubscriptionModel = defineModel(
  "pushSubscription",
  {
    userId: { type: "string", required: true, index: true },
    endpoint: { type: "string", required: true },
    keys: { type: "object", fields: { p256dh: "string", auth: "string" } },
    userAgent: "string",
  },
  { indexes: [[{ endpoint: 1 }, { unique: true, name: "uniq_push_endpoint" }]] },
);

/* ----------------------------------------------------------------- admin */

export const SupportTicketModel = defineModel("supportTicket", {
  userId: { type: "string", required: true, index: true },
  subject: "string",
  category: "string",
  message: "string",
  status: { type: "string", enum: ["open", "in-progress", "resolved"], default: "open" },
  priority: { type: "string", enum: ["low", "normal", "high"], default: "normal" },
  adminNote: "string",
});

export const AnnouncementModel = defineModel("announcement", {
  title: "string",
  body: "string",
  level: { type: "string", enum: ["info", "success", "warning"], default: "info" },
  active: { type: "boolean", default: true },
  startsAt: "date",
  endsAt: "date",
  createdBy: "string",
});

export const AdminAuditLogModel = defineModel(
  "adminAuditLog",
  {
    adminId: { type: "string", required: true, index: true },
    action: "string",
    targetType: "string",
    targetId: "string",
    meta: "mixed",
    ip: "string",
  },
  { indexes: [{ createdAt: -1 }] },
);

export const AppSettingsModel = defineModel(
  "appSettings",
  {
    key: { type: "string", required: true },
    maintenanceMode: { type: "boolean", default: false },
    maintenanceMessage: "string",
    registrationsOpen: { type: "boolean", default: true },
    features: "mixed",
    announcementBanner: "string",
  },
  { indexes: [[{ key: 1 }, { unique: true, name: "uniq_settings_key" }]] },
);

export const AccountDeletionRequestModel = defineModel("accountDeletionRequest", {
  userId: { type: "string", required: true, index: true },
  email: "string",
  reason: "string",
  status: { type: "string", enum: ["pending", "processed"], default: "pending" },
  processedAt: "date",
});

export const MODELS = {
  UserProfileModel,
  CoupleRoomModel,
  PartnerInvitationModel,
  DiaryEntryModel,
  DiaryReactionModel,
  DiaryCommentModel,
  MemoryModel,
  AlbumModel,
  MediaAssetModel,
  VoiceMemoryModel,
  DailyActivityModel,
  StreakModel,
  CoupleStreakModel,
  CelebrationEventModel,
  AchievementModel,
  UserAchievementModel,
  LoveLetterModel,
  MoodEntryModel,
  DailyQuestionModel,
  QuestionAnswerModel,
  BucketListItemModel,
  SpecialEventModel,
  AffectionEventModel,
  NotificationModel,
  NotificationPreferenceModel,
  PushSubscriptionModel,
  SupportTicketModel,
  AnnouncementModel,
  AdminAuditLogModel,
  AppSettingsModel,
  AccountDeletionRequestModel,
};
