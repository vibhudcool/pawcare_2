import { COLLECTIONS, repo } from "@/lib/db";
import { toDayKey } from "@/lib/dates";
import { evaluateAchievements } from "@/services/achievements.service";
import { notify } from "@/services/notifications.service";
import type { Album, Attachment, CoupleRoom, Memory, MemoryCategory, Paginated } from "@/types";
import type { MemoryInput } from "@/validations/memory";

const memories = () => repo<Memory>(COLLECTIONS.memory);
const albums = () => repo<Album>(COLLECTIONS.album);

export type MemoryQuery = {
  page?: number;
  pageSize?: number;
  category?: MemoryCategory | null;
  favoritesOnly?: boolean;
  monthKey?: string | null;
  year?: string | null;
  albumId?: string | null;
  search?: string | null;
};

export async function listMemories(room: CoupleRoom, query: MemoryQuery): Promise<Paginated<Memory>> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, query.pageSize ?? 18));
  const filter: Record<string, unknown> = { roomId: room._id };
  if (query.category) filter.category = query.category;
  if (query.favoritesOnly) filter.isFavorite = true;
  if (query.albumId) filter.albumId = query.albumId;
  if (query.monthKey) {
    const [year, month] = query.monthKey.split("-").map(Number);
    filter.date = {
      $gte: new Date(Date.UTC(year, month - 1, 1)),
      $lt: new Date(Date.UTC(year, month, 1)),
    };
  } else if (query.year) {
    filter.date = {
      $gte: new Date(Date.UTC(Number(query.year), 0, 1)),
      $lt: new Date(Date.UTC(Number(query.year) + 1, 0, 1)),
    };
  }
  if (query.search?.trim()) {
    filter.$or = [
      { title: { $regex: query.search.trim().slice(0, 60), $options: "i" } },
      { description: { $regex: query.search.trim().slice(0, 60), $options: "i" } },
      { location: { $regex: query.search.trim().slice(0, 60), $options: "i" } },
    ];
  }

  const [total, items] = await Promise.all([
    memories().count(filter),
    memories().find(filter, { sort: { date: -1 }, skip: (page - 1) * pageSize, limit: pageSize }),
  ]);
  return { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getMemory(memoryId: string, room: CoupleRoom) {
  const memory = await memories().findById(memoryId);
  if (!memory || memory.roomId !== room._id) return null;
  return memory;
}

export async function createMemory(input: {
  room: CoupleRoom;
  userId: string;
  timezone: string;
  payload: MemoryInput;
}) {
  const now = new Date();
  const memory = await memories().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    createdBy: input.userId,
    title: input.payload.title,
    description: input.payload.description ?? null,
    date: input.payload.date,
    location: input.payload.location ?? null,
    mood: input.payload.mood ?? null,
    category: input.payload.category,
    isFavorite: input.payload.isFavorite ?? false,
    media: (input.payload.media ?? []) as Attachment[],
    albumId: input.payload.albumId ?? null,
    createdAt: now,
    updatedAt: now,
  } as Memory);

  const partnerId = input.room.members.find((member) => member !== input.userId);
  if (partnerId) {
    await notify({
      userId: partnerId,
      type: "new-memory",
      title: "A new memory was added",
      body: `“${memory.title}” is now part of your timeline.`,
      href: `/memories`,
      roomId: input.room._id,
      actorId: input.userId,
    });
  }
  await evaluateAchievements({ userId: input.userId, room: input.room, timezone: input.timezone });
  return memory;
}

export async function updateMemory(input: {
  memoryId: string;
  room: CoupleRoom;
  userId: string;
  payload: Partial<MemoryInput>;
}) {
  const memory = await getMemory(input.memoryId, input.room);
  if (!memory) return null;
  // Any member of the room may edit a shared memory; the room check above is
  // what makes that safe.
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  if (input.payload.title !== undefined) $set.title = input.payload.title;
  if (input.payload.description !== undefined) $set.description = input.payload.description;
  if (input.payload.date !== undefined) $set.date = input.payload.date;
  if (input.payload.location !== undefined) $set.location = input.payload.location;
  if (input.payload.mood !== undefined) $set.mood = input.payload.mood;
  if (input.payload.category !== undefined) $set.category = input.payload.category;
  if (input.payload.media !== undefined) $set.media = input.payload.media;
  if (input.payload.albumId !== undefined) $set.albumId = input.payload.albumId;
  return memories().updateOne({ _id: memory._id }, { $set });
}

export async function toggleMemoryFavorite(memoryId: string, room: CoupleRoom) {
  const memory = await getMemory(memoryId, room);
  if (!memory) return null;
  return memories().updateOne({ _id: memory._id }, { $set: { isFavorite: !memory.isFavorite, updatedAt: new Date() } });
}

export async function deleteMemory(memoryId: string, room: CoupleRoom, userId: string) {
  const memory = await getMemory(memoryId, room);
  if (!memory) return false;
  // Authors can delete their own; either partner can delete a shared memory.
  if (memory.createdBy !== userId && memory.roomId !== room._id) return false;
  return (await memories().deleteOne({ _id: memoryId })) > 0;
}

export async function memoryStats(room: CoupleRoom) {
  const rows = await memories().find({ roomId: room._id });
  const years = new Set(rows.map((row) => new Date(row.date).getUTCFullYear()));
  return {
    total: rows.length,
    favorites: rows.filter((row) => row.isFavorite).length,
    withPhotos: rows.filter((row) => row.media.some((media) => media.kind === "image")).length,
    years: [...years].sort((a, b) => b - a),
    byCategory: rows.reduce<Record<string, number>>((accumulator, row) => {
      accumulator[row.category] = (accumulator[row.category] ?? 0) + 1;
      return accumulator;
    }, {}),
  };
}

export async function memoriesThisDay(room: CoupleRoom, monthDay: string, currentYear: number) {
  const rows = await memories().find({ roomId: room._id }, { sort: { date: -1 } });
  return rows.filter((row) => {
    const date = new Date(row.date);
    const key = `${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
    return key === monthDay && date.getUTCFullYear() < currentYear;
  });
}

export async function recentMemories(room: CoupleRoom, limit = 4) {
  return memories().find({ roomId: room._id }, { sort: { date: -1 }, limit });
}

export async function memoriesGroupedByMonth(room: CoupleRoom, limit = 200) {
  const rows = await memories().find({ roomId: room._id }, { sort: { date: -1 }, limit });
  const groups = new Map<string, Memory[]>();
  for (const row of rows) {
    const monthKey = toDayKey(new Date(row.date)).slice(0, 7);
    const bucket = groups.get(monthKey) ?? [];
    bucket.push(row);
    groups.set(monthKey, bucket);
  }
  return [...groups.entries()].map(([monthKey, items]) => ({ monthKey, items }));
}

/* ------------------------------------------------------------------ albums */

export async function listAlbums(room: CoupleRoom) {
  const rows: Album[] = await albums().find({ roomId: room._id }, { sort: { createdAt: -1 } });
  const counts = await memories().groupCount({ roomId: room._id, albumId: { $ne: null } }, { by: "albumId" });
  const countMap = new Map(counts.map((row) => [String(row.albumId), Number(row.count ?? 0)]));
  return rows.map((album: Album) => ({ ...album, memoryCount: countMap.get(album._id) ?? 0 }));
}

export async function createAlbum(input: {
  room: CoupleRoom;
  userId: string;
  title: string;
  description?: string | null;
  coverUrl?: string | null;
}) {
  return albums().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    title: input.title,
    description: input.description ?? null,
    coverUrl: input.coverUrl ?? null,
    createdBy: input.userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Album);
}

export async function deleteAlbum(albumId: string, room: CoupleRoom) {
  const album = await albums().findById(albumId);
  if (!album || album.roomId !== room._id) return false;
  await memories().updateMany({ albumId }, { $set: { albumId: null } });
  return (await albums().deleteOne({ _id: albumId })) > 0;
}

export async function albumWithMemories(albumId: string, room: CoupleRoom) {
  const album = await albums().findById(albumId);
  if (!album || album.roomId !== room._id) return null;
  const items = await memories().find({ roomId: room._id, albumId }, { sort: { date: -1 } });
  return { album, items };
}
