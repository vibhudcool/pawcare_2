import { COLLECTIONS, DuplicateRecordError, repo } from "@/lib/db";
import { sendConnectionAcceptedEmail, sendInvitationEmail } from "@/lib/mail";
import { notify } from "@/services/notifications.service";
import { getUserByEmail, getUserById, getProfile, updateProfile } from "@/services/profiles.service";
import type { AuthUser, CoupleRoom, PartnerInvitation, UserProfile } from "@/types";

const rooms = () => repo<CoupleRoom>(COLLECTIONS.coupleRoom);
const invitations = () => repo<PartnerInvitation>(COLLECTIONS.partnerInvitation);
const users = () => repo<AuthUser>(COLLECTIONS.user);

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Stable, order-independent identity for a couple, used as a unique index so
 * a pair of people can never end up with two rooms — even under a race. */
export function pairKeyFor(a: string, b: string): string {
  return [a, b].sort().join("::");
}

export function roomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
}

/** Unguessable invitation token (crypto-random, URL safe). */
export function invitationToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function getActiveRoom(userId: string): Promise<CoupleRoom | null> {
  return rooms().findOne({ members: userId, status: "active" }, { sort: { createdAt: -1 } });
}

export async function getRoomById(roomId: string): Promise<CoupleRoom | null> {
  return rooms().findById(roomId);
}

export async function getPartnerId(room: CoupleRoom, userId: string): Promise<string | null> {
  return room.members.find((member) => member !== userId) ?? null;
}

export async function getPartner(room: CoupleRoom, userId: string) {
  const partnerId = await getPartnerId(room, userId);
  if (!partnerId) return null;
  const [user, profile] = await Promise.all([getUserById(partnerId), getProfile(partnerId)]);
  if (!user) return null;
  return { user, profile };
}

export type SendRequestResult =
  | { status: "sent"; mode: "request" | "invitation" }
  | { status: "error"; error: string };

/**
 * Sends either a connection request (verified account exists) or an email
 * invitation (no verified account yet). The caller always shows the same
 * neutral confirmation so the endpoint cannot be used to enumerate members.
 */
export async function sendPartnerRequest(input: {
  userId: string;
  partnerEmail: string;
  partnerName?: string | null;
  message?: string | null;
}): Promise<SendRequestResult> {
  const email = normalizeEmail(input.partnerEmail);
  const me = await getUserById(input.userId);
  if (!me) return { status: "error", error: "Your account could not be found." };
  if (email === normalizeEmail(me.email)) {
    return { status: "error", error: "That is your own email address — try your partner's." };
  }
  if (await getActiveRoom(input.userId)) {
    return { status: "error", error: "You are already connected with a partner." };
  }

  const recent = await invitations().count({
    fromUserId: input.userId,
    createdAt: { $gte: new Date(Date.now() - 86_400_000) },
  });
  if (recent >= 8) {
    return { status: "error", error: "You've sent several requests today. Please try again tomorrow." };
  }

  const existing = await invitations().findOne({
    fromUserId: input.userId,
    toEmail: email,
    status: "pending",
  });
  if (existing) {
    // Re-send the same pending invitation instead of duplicating it.
    await deliverInvitation(existing, me, input.message ?? existing.message ?? null);
    return { status: "sent", mode: existing.toUserId ? "request" : "invitation" };
  }

  await invitations().updateMany(
    { fromUserId: input.userId, status: "pending", toEmail: { $ne: email } },
    { $set: { status: "cancelled", respondedAt: new Date(), updatedAt: new Date() } },
  );

  const target = await getUserByEmail(email);
  const verifiedTarget = target && target.emailVerified ? target : null;

  const invitation = await invitations().insert({
    _id: crypto.randomUUID(),
    fromUserId: input.userId,
    toUserId: verifiedTarget?.id ?? null,
    toEmail: email,
    status: "pending",
    message: input.message ?? null,
    token: invitationToken(),
    respondedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as PartnerInvitation);

  await deliverInvitation(invitation, me, input.message ?? null);

  // A verified member also gets an in-app notification; nothing about their
  // account is ever exposed to the sender.
  if (verifiedTarget) {
    const alreadyBusy = await getActiveRoom(verifiedTarget.id);
    if (!alreadyBusy) {
      await notify({
        userId: verifiedTarget.id,
        type: "partner-invitation",
        title: `${me.name} wants to connect with you`,
        body: "Open your connection requests to accept or decline. Nothing is shared until you both agree.",
        href: "/connect-partner",
        email: { to: verifiedTarget.email, subject: `${me.name} sent you a private request` },
      });
    }
  }

  if (input.partnerName) {
    await updateProfile(input.userId, { partnerFullName: input.partnerName });
  }
  await updateProfile(input.userId, { partnerEmail: email });

  return { status: "sent", mode: verifiedTarget ? "request" : "invitation" };
}

async function deliverInvitation(invitation: PartnerInvitation, me: AuthUser, message: string | null) {
  const url = invitation.toUserId
    ? `${APP_URL}/connect-partner?invite=${invitation.token}`
    : `${APP_URL}/register?invite=${invitation.token}&email=${encodeURIComponent(invitation.toEmail)}`;
  await sendInvitationEmail({
    to: invitation.toEmail,
    inviterName: me.name,
    message,
    url,
  });
}

export async function incomingInvitations(userId: string): Promise<PartnerInvitation[]> {
  const me = await getUserById(userId);
  if (!me) return [];
  const byId = await invitations().find({ toUserId: userId, status: "pending" }, { sort: { createdAt: -1 } });
  const byEmail = await invitations().find(
    { toEmail: normalizeEmail(me.email), toUserId: null, status: "pending" },
    { sort: { createdAt: -1 } },
  );
  const seen = new Set(byId.map((invitation) => invitation._id));
  return [...byId, ...byEmail.filter((invitation) => !seen.has(invitation._id))];
}

export async function sentInvitations(userId: string): Promise<PartnerInvitation[]> {
  return invitations().find({ fromUserId: userId, status: "pending" }, { sort: { createdAt: -1 } });
}

export async function invitationHistory(userId: string): Promise<PartnerInvitation[]> {
  return invitations().find(
    { $or: [{ fromUserId: userId }, { toUserId: userId }] },
    { sort: { createdAt: -1 }, limit: 20 },
  );
}

export async function invitationByToken(token: string): Promise<{ invitation: PartnerInvitation; inviter: AuthUser | null } | null> {
  const invitation = await invitations().findOne({ token });
  if (!invitation) return null;
  const inviter = await getUserById(invitation.fromUserId);
  return { invitation, inviter };
}

export async function cancelInvitation(userId: string, invitationId: string) {
  const result = await invitations().updateOne(
    { _id: invitationId, fromUserId: userId, status: "pending" },
    { $set: { status: "cancelled", respondedAt: new Date(), updatedAt: new Date() } },
  );
  return Boolean(result);
}

export async function rejectInvitation(userId: string, invitationId: string) {
  const invitation = await invitations().findOne({ _id: invitationId });
  if (!invitation || invitation.status !== "pending") {
    return { status: "error" as const, error: "This request is no longer available." };
  }
  const me = await getUserById(userId);
  const belongsToMe =
    invitation.toUserId === userId || (me && normalizeEmail(me.email) === normalizeEmail(invitation.toEmail));
  if (!belongsToMe) return { status: "error" as const, error: "This request is not yours to answer." };

  await invitations().updateOne(
    { _id: invitationId },
    { $set: { status: "rejected", respondedAt: new Date(), toUserId: userId, updatedAt: new Date() } },
  );
  return { status: "ok" as const };
}

export type AcceptResult =
  | { status: "ok"; room: CoupleRoom }
  | { status: "error"; error: string };

/**
 * Accepting is the only place a room is born. Ordering:
 * 1. claim the invitation atomically (pending -> accepted) so a double click,
 *    two tabs, or two devices can only ever succeed once;
 * 2. verify neither member already has an active room;
 * 3. insert the room; the unique `pairKey` index blocks duplicates;
 * 4. re-verify single-room membership and roll back on a lost race.
 */
export async function acceptInvitation(userId: string, invitationId: string): Promise<AcceptResult> {
  const me = await getUserById(userId);
  if (!me) return { status: "error", error: "Your account could not be found." };
  if (!me.emailVerified) {
    return { status: "error", error: "Verify your email address before accepting a connection request." };
  }

  const invitation = await invitations().findOne({ _id: invitationId });
  if (!invitation) return { status: "error", error: "This request is no longer available." };
  if (invitation.status !== "pending") {
    return { status: "error", error: "This request has already been answered." };
  }
  const intendedForMe =
    invitation.toUserId === userId || normalizeEmail(invitation.toEmail) === normalizeEmail(me.email);
  if (!intendedForMe) return { status: "error", error: "This request is not yours to answer." };
  if (invitation.fromUserId === userId) {
    return { status: "error", error: "You cannot connect with yourself." };
  }

  if (await getActiveRoom(userId)) {
    return { status: "error", error: "You are already connected with a partner." };
  }
  const inviter = await getUserById(invitation.fromUserId);
  if (!inviter) return { status: "error", error: "The sender's account is no longer available." };
  if (inviter.suspended) return { status: "error", error: "This request can no longer be completed." };
  if (await getActiveRoom(inviter.id)) {
    return { status: "error", error: "This person is already connected with someone else." };
  }

  const claimed = await invitations().updateOne(
    { _id: invitationId, status: "pending" },
    { $set: { status: "accepted", respondedAt: new Date(), toUserId: userId, updatedAt: new Date() } },
  );
  if (!claimed) return { status: "error", error: "This request has already been answered." };

  const pairKey = pairKeyFor(inviter.id, userId);
  const existingRoom = await rooms().findOne({ pairKey, status: "active" });
  if (existingRoom) return { status: "ok", room: existingRoom };

  const inviterProfile = await getProfile(inviter.id);
  const myProfile = await getProfile(userId);

  let room: CoupleRoom;
  try {
    room = await rooms().insert({
      _id: crypto.randomUUID(),
      roomCode: roomCode(),
      pairKey,
      members: [inviter.id, userId],
      status: "active",
      timezone: myProfile?.timezone ?? inviterProfile?.timezone ?? "Asia/Kolkata",
      createdBy: inviter.id,
      connectedAt: new Date(),
      disconnectedAt: null,
      disconnectedBy: null,
      relationshipStartDate: inviterProfile?.relationshipStartDate ?? null,
      anniversaryDate: inviterProfile?.anniversaryDate ?? null,
      relationshipNickname: inviterProfile?.relationshipNickname ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as CoupleRoom);
  } catch (error) {
    if (error instanceof DuplicateRecordError) {
      const duplicate = await rooms().findOne({ pairKey, status: "active" });
      if (duplicate) return { status: "ok", room: duplicate };
    }
    throw error;
  }

  // Lost-race guard: if both members were simultaneously accepted elsewhere,
  // the room we just created would give someone two active partners.
  for (const memberId of room.members) {
    const activeRooms = await rooms().count({ members: memberId, status: "active" });
    if (activeRooms > 1) {
      await rooms().deleteOne({ _id: room._id });
      return { status: "error", error: "Someone involved just connected with another partner. Please try again." };
    }
  }

  // Mirror the relationship dates onto both profiles so each partner sees the
  // same "together since" value; identities are never overwritten.
  const startDate = inviterProfile?.relationshipStartDate ?? null;
  for (const profile of [inviterProfile, myProfile]) {
    if (!profile) continue;
    if (!profile.relationshipStartDate && startDate) {
      await updateProfile(profile.userId, { relationshipStartDate: startDate });
    }
    if (!profile.partnerFullName) {
      const other = profile.userId === inviter.id ? myProfile : inviterProfile;
      if (other?.fullName) await updateProfile(profile.userId, { partnerFullName: other.fullName });
    }
  }

  await notify({
    userId: inviter.id,
    type: "connection-accepted",
    title: `${me.name} accepted your request`,
    body: "Your private room is ready. Only the two of you can see what lives inside.",
    href: "/dashboard",
    roomId: room._id,
    actorId: userId,
  });
  await notify({
    userId,
    type: "connection-accepted",
    title: `You and ${inviter.name} are connected`,
    body: "Your shared room is ready. Write the first page of your story.",
    href: "/diary/new",
    roomId: room._id,
    actorId: inviter.id,
  });
  await sendConnectionAcceptedEmail({ to: inviter.email, partnerName: me.name });

  return { status: "ok", room };
}

/**
 * Disconnects a couple. Shared-room access is revoked immediately because every
 * read path resolves the room through `status: "active"`. Entries are retained
 * for each author to export; nothing is ever migrated to a future relationship.
 */
export async function disconnectRelationship(userId: string, confirmation: string) {
  if (confirmation.trim().toUpperCase() !== "DISCONNECT") {
    return { status: "error" as const, error: 'Type DISCONNECT to confirm.' };
  }
  const room = await getActiveRoom(userId);
  if (!room) return { status: "error" as const, error: "You are not connected with anyone right now." };

  const partnerId = await getPartnerId(room, userId);
  await rooms().updateOne(
    { _id: room._id, status: "active" },
    { $set: { status: "disconnected", disconnectedAt: new Date(), disconnectedBy: userId, updatedAt: new Date() } },
  );
  await invitations().updateMany(
    { fromUserId: { $in: room.members }, status: "pending" },
    { $set: { status: "cancelled", updatedAt: new Date() } },
  );

  if (partnerId) {
    await notify({
      userId: partnerId,
      type: "system",
      title: "Your shared room has been closed",
      body: "Your own diary entries remain yours and can be exported from Settings.",
      href: "/settings",
      roomId: room._id,
    });
  }
  return { status: "ok" as const };
}

export async function updateRoomSettings(
  roomId: string,
  userId: string,
  patch: {
    timezone?: string;
    relationshipStartDate?: Date | null;
    anniversaryDate?: Date | null;
    relationshipNickname?: string | null;
  },
) {
  const room = await rooms().findById(roomId);
  if (!room || room.status !== "active" || !room.members.includes(userId)) {
    return null;
  }
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  Object.entries(patch).forEach(([key, value]) => {
    if (value !== undefined) $set[key] = value;
  });
  return rooms().updateOne({ _id: roomId }, { $set });
}

export async function coupleRoomStats() {
  const [total, active] = await Promise.all([rooms().count({}), rooms().count({ status: "active" })]);
  return { total, active, pendingInvitations: await invitations().count({ status: "pending" }) };
}

/** Exposed for tests and admin tooling: detects invalid/duplicate rooms. */
export async function findRoomAnomalies() {
  const active = await rooms().find({ status: "active" });
  const byPair = new Map<string, number>();
  const byMember = new Map<string, number>();
  for (const room of active) {
    byPair.set(room.pairKey, (byPair.get(room.pairKey) ?? 0) + 1);
    for (const member of room.members) byMember.set(member, (byMember.get(member) ?? 0) + 1);
  }
  return {
    duplicatePairs: [...byPair.entries()].filter(([, count]) => count > 1).map(([pairKey]) => pairKey),
    membersWithMultipleRooms: [...byMember.entries()].filter(([, count]) => count > 1).map(([id]) => id),
    roomsWithWrongSize: active.filter((room) => room.members.length !== 2).map((room) => room._id),
  };
}

export async function getMemberProfiles(room: CoupleRoom): Promise<Array<{ user: AuthUser; profile: UserProfile | null }>> {
  const result: Array<{ user: AuthUser; profile: UserProfile | null }> = [];
  for (const memberId of room.members) {
    const user = await users().findById(memberId);
    if (user) result.push({ user, profile: await getProfile(memberId) });
  }
  return result;
}
