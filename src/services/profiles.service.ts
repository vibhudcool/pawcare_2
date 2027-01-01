import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { safeTimeZone } from "@/lib/dates";
import type { AuthUser, PrivacySettings, UserProfile } from "@/types";

const profiles = () => repo<UserProfile>(COLLECTIONS.userProfile);
const users = () => repo<AuthUser>(COLLECTIONS.user);

export const DEFAULT_PRIVACY: PrivacySettings = {
  showBirthday: true,
  showRelationshipStart: true,
  showStreaks: true,
  showMoodHistory: true,
  showAchievements: true,
};

/** Every authenticated request has a profile; create it on first use so
 * Google OAuth sign-ups (which skip onboarding) still work. */
export async function ensureProfile(user: Pick<AuthUser, "id" | "name" | "email" | "image">): Promise<UserProfile> {
  const existing = await profiles().findOne({ userId: user.id });
  if (existing) return existing;
  try {
    return await profiles().insert({
    _id: crypto.randomUUID(),
    userId: user.id,
    fullName: user.name ?? "",
    nickname: null,
    dateOfBirth: null,
    timezone: safeTimeZone(process.env.DEFAULT_TIMEZONE),
    bio: null,
    avatarUrl: user.image ?? null,
    coverUrl: null,
    partnerFullName: null,
    partnerEmail: null,
    partnerDateOfBirth: null,
    relationshipStartDate: null,
    anniversaryDate: null,
    relationshipNickname: null,
    onboardingComplete: false,
    onboardingStep: 0,
    privacy: DEFAULT_PRIVACY,
    featuredAchievement: null,
    lastActiveAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  } as UserProfile);
  } catch (error) {
    // Two concurrent requests (e.g. layout + page) can both try to create the
    // profile; the unique index keeps one, and the loser reads it back.
    if (error instanceof DuplicateRecordError) {
      const concurrent = await profiles().findOne({ userId: user.id });
      if (concurrent) return concurrent;
    }
    throw error;
  }
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  return profiles().findOne({ userId });
}

export async function updateProfile(
  userId: string,
  patch: Partial<Omit<UserProfile, "_id" | "userId" | "createdAt" | "updatedAt">>,
): Promise<UserProfile | null> {
  const set: Record<string, unknown> = { updatedAt: new Date() };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) set[key] = value;
  }
  return profiles().updateOne({ userId }, { $set: set });
}

export async function completeOnboarding(userId: string, patch: Partial<UserProfile>) {
  return updateProfile(userId, { ...patch, onboardingComplete: true, onboardingStep: 3 });
}

export async function touchLastActive(userId: string) {
  await profiles().updateOne({ userId }, { $set: { lastActiveAt: new Date() } });
}

export async function getUserById(userId: string): Promise<AuthUser | null> {
  // Better Auth rows expose `id`; MongoDB persists it as `_id`.
  return users().findOne({ $or: [{ id: userId }, { _id: userId }] });
}

export async function getUserByEmail(email: string): Promise<AuthUser | null> {
  return users().findOne({ email: email.trim().toLowerCase() });
}

export async function listAuthUsers(options: { limit?: number } = {}) {
  return users().find({}, { sort: { createdAt: -1 }, limit: options.limit ?? 50 });
}

export async function getPartnerSummary(userId: string) {
  const partner = await getUserById(userId);
  if (!partner) return null;
  return { id: partner.id, name: partner.name, image: partner.image ?? null };
}

/** Field-level privacy: only the owner and their partner ever reach this data,
 * and within the couple certain fields can still be hidden by the owner. */
export function visibleProfileFields(profile: UserProfile, viewerIsOwner: boolean) {
  const p = profile.privacy ?? DEFAULT_PRIVACY;
  return {
    birthday: viewerIsOwner || p.showBirthday ? profile.dateOfBirth : null,
    relationshipStart: viewerIsOwner || p.showRelationshipStart ? profile.relationshipStartDate : null,
    streaks: viewerIsOwner || p.showStreaks,
    moodHistory: viewerIsOwner || p.showMoodHistory,
    achievements: viewerIsOwner || p.showAchievements,
  };
}
