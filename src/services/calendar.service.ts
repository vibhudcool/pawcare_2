import { COLLECTIONS, repo } from "@/lib/db";
import { nextAnnualOccurrence, shiftDayKey, todayKey } from "@/lib/dates";
import type { CoupleRoom, SpecialEvent } from "@/types";
import type { specialEventSchema } from "@/validations/calendar";
import type { z } from "zod";

const events = () => repo<SpecialEvent>(COLLECTIONS.specialEvent);

export type SpecialEventInput = z.infer<typeof specialEventSchema>;

export async function listSpecialEvents(room: CoupleRoom) {
  return events().find({ roomId: room._id }, { sort: { date: 1 } });
}

export async function createSpecialEvent(input: { room: CoupleRoom; userId: string; payload: SpecialEventInput }) {
  return events().insert({
    _id: crypto.randomUUID(),
    roomId: input.room._id,
    createdBy: input.userId,
    title: input.payload.title,
    description: input.payload.description ?? null,
    date: input.payload.date,
    type: input.payload.type,
    recurring: input.payload.recurring,
    reminderDays: input.payload.reminderDays ?? [0, 3],
    createdAt: new Date(),
    updatedAt: new Date(),
  } as SpecialEvent);
}

export async function deleteSpecialEvent(id: string, room: CoupleRoom) {
  const existing = await events().findById(id);
  if (!existing || existing.roomId !== room._id) return false;
  return (await events().deleteOne({ _id: id })) > 0;
}

export type Countdown = {
  id: string;
  title: string;
  type: SpecialEvent["type"] | "anniversary" | "birthday" | "together";
  date: Date;
  daysRemaining: number;
  recurring: boolean;
  yearsCount?: number;
};

/** Upcoming dates: automatic birthdays/anniversary plus custom events. */
export function buildCountdowns(input: {
  events: SpecialEvent[];
  relationshipStartDate?: Date | null;
  anniversaryDate?: Date | null;
  myBirthday?: Date | null;
  partnerBirthday?: Date | null;
  timezone: string;
  now?: Date;
}): Countdown[] {
  const now = input.now ?? new Date();
  const countdowns: Countdown[] = [];

  for (const event of input.events) {
    const source = new Date(event.date);
    if (event.recurring === "yearly") {
      const next = nextAnnualOccurrence(source, input.timezone, now);
      countdowns.push({
        id: event._id,
        title: event.title,
        type: event.type,
        date: next.date,
        daysRemaining: next.daysRemaining,
        recurring: true,
        yearsCount: next.yearsCount,
      });
    } else {
      const days = Math.max(
        0,
        Math.round((Date.UTC(source.getUTCFullYear(), source.getUTCMonth(), source.getUTCDate()) - Date.parse(`${todayKey(input.timezone, now)}T00:00:00Z`)) / 86_400_000),
      );
      if (days >= 0 || event.type === "milestone") {
        countdowns.push({
          id: event._id,
          title: event.title,
          type: event.type,
          date: source,
          daysRemaining: days,
          recurring: false,
        });
      }
    }
  }

  const pushAnnual = (title: string, date: Date | null | undefined, type: Countdown["type"]) => {
    if (!date) return;
    const next = nextAnnualOccurrence(date, input.timezone, now);
    countdowns.push({
      id: `${type}-${title}`,
      title,
      type,
      date: next.date,
      daysRemaining: next.daysRemaining,
      recurring: true,
      yearsCount: next.yearsCount,
    });
  };

  pushAnnual("Our anniversary", input.anniversaryDate, "anniversary");
  if (!input.anniversaryDate) pushAnnual("Anniversary of us", input.relationshipStartDate, "anniversary");
  pushAnnual("Your birthday", input.myBirthday, "birthday");
  pushAnnual("Their birthday", input.partnerBirthday, "birthday");

  return countdowns.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export async function relationshipMilestones(relationshipStartDate: Date | null, timezone: string) {
  if (!relationshipStartDate) return [];
  const start = new Date(relationshipStartDate);
  const now = new Date();
  const thresholds = [100, 365, 500, 730, 1000, 1095, 1460, 1825];
  return thresholds
    .map((days) => {
      const date = new Date(start.getTime() + days * 86_400_000);
      const daysRemaining = Math.round(
        (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) -
          Date.parse(`${todayKey(timezone, now)}T00:00:00Z`)) /
          86_400_000,
      );
      return { days, date, daysRemaining };
    })
    .filter((milestone) => milestone.daysRemaining >= 0)
    .slice(0, 4);
}

export async function eventsInRange(room: CoupleRoom, fromDayKey: string, toDayKey: string) {
  const rows = await events().find({ roomId: room._id, date: { $gte: new Date(`${fromDayKey}T00:00:00Z`), $lte: new Date(`${toDayKey}T23:59:59Z`) } });
  return rows;
}

export async function monthEventMap(room: CoupleRoom, monthKey: string) {
  const start = `${monthKey}-01`;
  const end = shiftDayKey(start, 31).slice(0, 7) === monthKey ? shiftDayKey(start, 31) : `${monthKey}-31`;
  const rows = await events().find({
    roomId: room._id,
    date: { $gte: new Date(`${start}T00:00:00Z`), $lte: new Date(`${end}T23:59:59Z`) },
  });
  const map: Record<string, SpecialEvent[]> = {};
  for (const row of rows) {
    const key = new Date(row.date).toISOString().slice(0, 10);
    map[key] = [...(map[key] ?? []), row];
  }
  return map;
}
