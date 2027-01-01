import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getAuth } from "@/lib/auth";
import { getActiveRoom, getPartner } from "@/services/couple.service";
import { ensureProfile, getUserById } from "@/services/profiles.service";
import type { AuthUser, CoupleRoom, Role, SessionUser, UserProfile } from "@/types";

export const getSession = cache(async () => {
  const auth = await getAuth();
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch {
    return null;
  }
});

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const session = await getSession();
  if (!session?.user) return null;
  const user = await getUserById(session.user.id);
  if (!user) return null;
  return user;
});

export function toSessionUser(user: AuthUser): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: (user.role as Role) ?? "user",
    emailVerified: Boolean(user.emailVerified),
    image: user.image ?? null,
  };
}

/** Any authenticated route handler / server action starts here. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.suspended) redirect("/suspended");
  return user;
}

export async function requireOnboardedUser(): Promise<{ user: AuthUser; profile: UserProfile }> {
  const user = await requireUser();
  const profile = await ensureProfile(user);
  if (!profile.onboardingComplete) redirect("/onboarding");
  return { user, profile };
}

export type CoupleContext = {
  user: AuthUser;
  profile: UserProfile;
  room: CoupleRoom;
  partnerId: string;
  partner: { user: AuthUser; profile: UserProfile | null };
};

/** Resolves the active couple room and authorises membership. Every feature
 * that touches shared data goes through this helper, so a suspended or
 * disconnected membership can never keep reading the room. */
export async function requireCouple(): Promise<CoupleContext> {
  const { user, profile } = await requireOnboardedUser();
  const room = await getActiveRoom(user.id);
  if (!room) redirect("/connect-partner");
  if (!room.members.includes(user.id)) redirect("/connect-partner");
  if (room.status !== "active") redirect("/connect-partner");
  const partnerId = room.members.find((member) => member !== user.id);
  if (!partnerId) redirect("/connect-partner");
  const partner = await getPartner(room, user.id);
  if (!partner) redirect("/connect-partner");
  return { user, profile, room, partnerId, partner };
}

export async function getCoupleContext(): Promise<CoupleContext | null> {
  const user = await getCurrentUser();
  if (!user || user.suspended) return null;
  const profile = await ensureProfile(user);
  const room = await getActiveRoom(user.id);
  if (!room) return null;
  const partnerId = room.members.find((member) => member !== user.id);
  if (!partnerId) return null;
  const partner = await getPartner(room, user.id);
  if (!partner) return null;
  return { user, profile, room, partnerId, partner };
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

/** API-facing guards: return the user or `null` (callers respond with 401/403)
 * instead of redirecting, which is what fetches and webhooks need. */
export async function apiUser(): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user || user.suspended) return null;
  return user;
}

export async function apiAdmin(): Promise<AuthUser | null> {
  const user = await apiUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === "admin";
}
