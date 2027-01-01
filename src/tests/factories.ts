import { COLLECTIONS, repo } from "@/lib/db";
import type { AuthUser, CoupleRoom, UserProfile } from "@/types";

let counter = 0;

export async function makeUser(overrides: Partial<AuthUser> = {}): Promise<AuthUser> {
  counter += 1;
  const id = overrides.id ?? `user-${counter}-${Math.random().toString(36).slice(2, 8)}`;
  const user = {
    _id: id,
    id,
    name: overrides.name ?? `Member ${counter}`,
    email: overrides.email ?? `member-${counter}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    emailVerified: overrides.emailVerified ?? true,
    image: null,
    role: overrides.role ?? "user",
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as AuthUser;
  await repo<AuthUser>(COLLECTIONS.user).insert(user);
  return user;
}

export async function makeProfile(user: AuthUser): Promise<UserProfile> {
  return repo<UserProfile>(COLLECTIONS.userProfile).insert({
    _id: `profile-${user.id}`,
    userId: user.id,
    fullName: user.name,
    timezone: "Asia/Kolkata",
    onboardingComplete: true,
    onboardingStep: 4,
    privacy: {
      showBirthday: true,
      showRelationshipStart: true,
      showStreaks: true,
      showMoodHistory: true,
      showAchievements: true,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  } as UserProfile);
}

export async function makeRoom(a: AuthUser, b: AuthUser, overrides: Partial<CoupleRoom> = {}): Promise<CoupleRoom> {
  const pairKey = [a.id, b.id].sort().join("::");
  return repo<CoupleRoom>(COLLECTIONS.coupleRoom).insert({
    _id: `room-${pairKey}`,
    roomCode: `ROOM${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    pairKey,
    members: [a.id, b.id],
    status: "active",
    timezone: "Asia/Kolkata",
    createdBy: a.id,
    connectedAt: new Date(),
    relationshipStartDate: new Date("2024-02-14T00:00:00.000Z"),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as CoupleRoom);
}

export async function makeCouple() {
  const a = await makeUser({ name: "Aarav" });
  const b = await makeUser({ name: "Meera" });
  await makeProfile(a);
  await makeProfile(b);
  const room = await makeRoom(a, b);
  return { a, b, room };
}
