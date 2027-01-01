import { COLLECTIONS, repo } from "@/lib/db";
import { evaluateAchievements } from "@/services/achievements.service";
import { notify } from "@/services/notifications.service";
import type { AffectionEvent, AffectionType, CoupleRoom } from "@/types";
import { AFFECTION_OPTIONS } from "@/lib/constants";

const affection = () => repo<AffectionEvent>(COLLECTIONS.affectionEvent);

export async function sendAffection(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  type: AffectionType;
  message?: string | null;
}) {
  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (!partnerId) return null;
  const meta = AFFECTION_OPTIONS.find((option) => option.value === input.type);
  const event = await affection().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    fromUserId: input.userId,
    toUserId: partnerId,
    type: input.type,
    message: input.message?.trim().slice(0, 140) || null,
    seenAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as AffectionEvent);

  await notify({
    userId: partnerId,
    type: "affection",
    title: `${meta?.emoji ?? "💞"} ${meta?.label ?? "A little affection"}`,
    body: event.message ?? "Your partner is thinking of you right now.",
    href: "/dashboard",
    roomId: input.room._id,
    actorId: input.userId,
  });
  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return event;
}

export async function affectionHistory(room: CoupleRoom, limit = 30) {
  return affection().find({ roomId: room._id }, { sort: { createdAt: -1 }, limit });
}

export async function unseenAffection(userId: string) {
  return affection().find({ toUserId: userId, seenAt: null }, { sort: { createdAt: -1 }, limit: 5 });
}

export async function markAffectionSeen(userId: string) {
  return affection().updateMany({ toUserId: userId, seenAt: null }, { $set: { seenAt: new Date() } });
}

export async function affectionCounts(room: CoupleRoom) {
  const rows = await affection().find({ roomId: room._id }, { limit: 500 });
  const byType = rows.reduce<Record<string, number>>((accumulator, row) => {
    accumulator[row.type] = (accumulator[row.type] ?? 0) + 1;
    return accumulator;
  }, {});
  return { total: rows.length, byType };
}
