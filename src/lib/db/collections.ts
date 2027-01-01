/**
 * Central registry of collections and their unique indexes.
 *
 * The same registry drives (a) MongoDB Atlas index creation through Mongoose
 * models and (b) uniqueness enforcement in the persistent local store, so a
 * constraint can never be honoured by one backend and ignored by the other.
 */

export const COLLECTIONS = {
  // Better Auth collections (owned by the auth adapter)
  user: "user",
  session: "session",
  account: "account",
  verification: "verification",

  // Application collections
  userProfile: "userProfile",
  coupleRoom: "coupleRoom",
  partnerInvitation: "partnerInvitation",
  diaryEntry: "diaryEntry",
  diaryReaction: "diaryReaction",
  diaryComment: "diaryComment",
  memory: "memory",
  album: "album",
  mediaAsset: "mediaAsset",
  dailyActivity: "dailyActivity",
  streak: "streak",
  coupleStreak: "coupleStreak",
  celebrationEvent: "celebrationEvent",
  achievement: "achievement",
  userAchievement: "userAchievement",
  loveLetter: "loveLetter",
  moodEntry: "moodEntry",
  dailyQuestion: "dailyQuestion",
  questionAnswer: "questionAnswer",
  bucketListItem: "bucketListItem",
  specialEvent: "specialEvent",
  voiceMemory: "voiceMemory",
  affectionEvent: "affectionEvent",
  notification: "notification",
  notificationPreference: "notificationPreference",
  pushSubscription: "pushSubscription",
  supportTicket: "supportTicket",
  announcement: "announcement",
  adminAuditLog: "adminAuditLog",
  appSettings: "appSettings",
  accountDeletionRequest: "accountDeletionRequest",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

export type UniqueIndex = { name: string; fields: string[] };

export const UNIQUE_INDEXES: Partial<Record<CollectionName, UniqueIndex[]>> = {
  user: [{ name: "uniq_user_email", fields: ["email"] }],
  session: [{ name: "uniq_session_token", fields: ["token"] }],
  account: [{ name: "uniq_account_provider", fields: ["providerId", "accountId"] }],
  userProfile: [{ name: "uniq_profile_user", fields: ["userId"] }],
  coupleRoom: [
    { name: "uniq_room_code", fields: ["roomCode"] },
    { name: "uniq_room_pair", fields: ["pairKey"] },
  ],
  partnerInvitation: [{ name: "uniq_invitation_token", fields: ["token"] }],
  diaryReaction: [{ name: "uniq_reaction_entry_user", fields: ["entryId", "userId"] }],
  dailyActivity: [{ name: "uniq_activity_user_day", fields: ["userId", "dayKey"] }],
  streak: [{ name: "uniq_streak_user", fields: ["userId"] }],
  coupleStreak: [{ name: "uniq_couple_streak_room", fields: ["roomId"] }],
  achievement: [{ name: "uniq_achievement_code", fields: ["code"] }],
  userAchievement: [{ name: "uniq_user_achievement", fields: ["userId", "code"] }],
  celebrationEvent: [{ name: "uniq_celebration", fields: ["userId", "celebrationKey"] }],
  moodEntry: [{ name: "uniq_mood_user_day", fields: ["userId", "dayKey"] }],
  questionAnswer: [{ name: "uniq_answer", fields: ["userId", "questionId", "dayKey"] }],
  notificationPreference: [{ name: "uniq_notification_pref_user", fields: ["userId"] }],
  pushSubscription: [{ name: "uniq_push_endpoint", fields: ["endpoint"] }],
  appSettings: [{ name: "uniq_settings_key", fields: ["key"] }],
};

/** Non-unique indexes that materially help the read paths. */
export const SECONDARY_INDEXES: Partial<Record<CollectionName, string[][]>> = {
  diaryEntry: [
    ["roomId", "status", "publishedAt"],
    ["authorId", "dayKey"],
    ["roomId", "visibility"],
  ],
  memory: [["roomId", "date"]],
  notification: [["userId", "createdAt"]],
  loveLetter: [
    ["roomId", "unlockAt"],
    ["toUserId", "unlockAt"],
  ],
  moodEntry: [["roomId", "dayKey"]],
  dailyActivity: [["roomId", "dayKey"]],
  specialEvent: [["roomId", "date"]],
  adminAuditLog: [["createdAt"]],
  coupleRoom: [["members"]],
};
