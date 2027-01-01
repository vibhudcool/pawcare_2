import { COLLECTIONS, repo } from "@/lib/db";
import { evaluateAchievements } from "@/services/achievements.service";
import { notify } from "@/services/notifications.service";
import type { BucketListItem, CoupleRoom } from "@/types";
import type { bucketItemSchema } from "@/validations/bucket";
import type { z } from "zod";

const items = () => repo<BucketListItem>(COLLECTIONS.bucketListItem);

export type BucketInput = z.infer<typeof bucketItemSchema>;

export async function listBucketItems(room: CoupleRoom) {
  return items().find({ roomId: room._id }, { sort: { completed: 1, createdAt: -1 } });
}

export async function createBucketItem(input: { room: CoupleRoom; userId: string; payload: BucketInput }) {
  const item = await items().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    createdBy: input.userId,
    title: input.payload.title,
    description: input.payload.description ?? null,
    category: input.payload.category,
    priority: input.payload.priority,
    targetDate: input.payload.targetDate ?? null,
    completed: false,
    completedAt: null,
    completedBy: null,
    photoUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as BucketListItem);

  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (partnerId) {
    await notify({
      userId: partnerId,
      type: "system",
      title: "New bucket list dream",
      body: `“${item.title}” was added to your shared list.`,
      href: "/bucket-list",
      roomId: input.room._id,
      actorId: input.userId,
    });
  }
  return item;
}

export async function updateBucketItem(input: {
  id: string;
  room: CoupleRoom;
  payload: Partial<BucketInput>;
}) {
  const existing = await items().findById(input.id);
  if (!existing || existing.roomId !== input.room._id) return null;
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  if (input.payload.title !== undefined) $set.title = input.payload.title;
  if (input.payload.description !== undefined) $set.description = input.payload.description;
  if (input.payload.category !== undefined) $set.category = input.payload.category;
  if (input.payload.priority !== undefined) $set.priority = input.payload.priority;
  if (input.payload.targetDate !== undefined) $set.targetDate = input.payload.targetDate;
  return items().updateOne({ _id: existing._id }, { $set });
}

export async function toggleBucketComplete(input: {
  id: string;
  room: CoupleRoom;
  userId: string;
  timezone: string;
  completed: boolean;
  photoUrl?: string;
}) {
  const existing = await items().findById(input.id);
  if (!existing || existing.roomId !== input.room._id) return null;
  const updated = await items().updateOne(
    { _id: existing._id },
    {
      $set: {
        completed: input.completed,
        completedAt: input.completed ? new Date() : null,
        completedBy: input.completed ? input.userId : null,
        photoUrl: input.completed ? (input.photoUrl ?? existing.photoUrl ?? null) : null,
        updatedAt: new Date(),
      },
    },
  );
  if (input.completed) {
    const partnerId = input.room.members.find((member) => member !== input.userId);
    if (partnerId) {
      await notify({
        userId: partnerId,
        type: "system",
        title: "A dream came true",
        body: `“${existing.title}” is now ticked off your bucket list.`,
        href: "/bucket-list",
        roomId: input.room._id,
        actorId: input.userId,
      });
    }
    await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  }
  return updated;
}

export async function deleteBucketItem(id: string, room: CoupleRoom) {
  const existing = await items().findById(id);
  if (!existing || existing.roomId !== room._id) return false;
  return (await items().deleteOne({ _id: id })) > 0;
}

export function bucketProgress(items: BucketListItem[]) {
  const completed = items.filter((item) => item.completed).length;
  const byCategory = items.reduce<Record<string, { total: number; completed: number }>>((accumulator, item) => {
    const bucket = (accumulator[item.category] = accumulator[item.category] ?? { total: 0, completed: 0 });
    bucket.total += 1;
    if (item.completed) bucket.completed += 1;
    return accumulator;
  }, {});
  return {
    total: items.length,
    completed,
    remaining: items.length - completed,
    percent: items.length === 0 ? 0 : Math.round((completed / items.length) * 100),
    byCategory,
  };
}
