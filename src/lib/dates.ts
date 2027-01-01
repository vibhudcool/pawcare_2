/** Timezone-aware date helpers.
 *
 * A "day key" is a YYYY-MM-DD string resolved in a specific IANA timezone.
 * Streaks are always computed from server timestamps projected into the
 * couple's agreed timezone, never from client-supplied dates or device clocks.
 */

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function safeTimeZone(timeZone?: string | null): string {
  if (timeZone && isValidTimeZone(timeZone)) return timeZone;
  return process.env.DEFAULT_TIMEZONE && isValidTimeZone(process.env.DEFAULT_TIMEZONE)
    ? (process.env.DEFAULT_TIMEZONE as string)
    : DEFAULT_TIMEZONE;
}

/** YYYY-MM-DD for `date` in `timeZone`. */
export function toDayKey(date: Date | string | number = new Date(), timeZone?: string | null): string {
  const value = date instanceof Date ? date : new Date(date);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(value);
}

export function todayKey(timeZone?: string | null, now: Date = new Date()): string {
  return toDayKey(now, timeZone);
}

/** Day key shifted by `days` (negative moves backwards). */
export function shiftDayKey(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const base = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function dayKeyToDate(dayKey: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

export function daysBetweenKeys(from: string, to: string): number {
  return Math.round((dayKeyToDate(to).getTime() - dayKeyToDate(from).getTime()) / 86_400_000);
}

export function isSameOrAdjacent(previous: string, next: string): boolean {
  return daysBetweenKeys(previous, next) === 1;
}

export function eachDayKey(startKey: string, endKey: string): string[] {
  const total = Math.max(0, daysBetweenKeys(startKey, endKey));
  return Array.from({ length: total + 1 }, (_, index) => shiftDayKey(startKey, index));
}

export function isValidDayKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(dayKeyToDate(value).getTime());
}

/** Human relationship duration: years, months, days plus the raw day count. */
export function relationshipDuration(start: Date | string, now: Date = new Date()) {
  const startDate = start instanceof Date ? start : new Date(start);
  const totalDays = Math.max(0, Math.floor((now.getTime() - startDate.getTime()) / 86_400_000));
  let years = now.getFullYear() - startDate.getFullYear();
  let months = now.getMonth() - startDate.getMonth();
  let days = now.getDate() - startDate.getDate();
  if (days < 0) {
    months -= 1;
    const previousMonth = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += previousMonth;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days, totalDays };
}

/** Next yearly occurrence of a date (birthday/anniversary) and days remaining. */
export function nextAnnualOccurrence(date: Date | string, timeZone?: string | null, now: Date = new Date()) {
  const source = date instanceof Date ? date : new Date(date);
  const today = dayKeyToDate(todayKey(timeZone, now));
  const month = source.getUTCMonth();
  const day = source.getUTCDate();
  let next = new Date(Date.UTC(today.getUTCFullYear(), month, day));
  if (next.getTime() < today.getTime()) next = new Date(Date.UTC(today.getUTCFullYear() + 1, month, day));
  const daysRemaining = Math.round((next.getTime() - today.getTime()) / 86_400_000);
  return {
    date: next,
    daysRemaining,
    isToday: daysRemaining === 0,
    yearsCount: next.getUTCFullYear() - source.getUTCFullYear(),
  };
}

export function formatDayKey(dayKey: string, options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(dayKeyToDate(dayKey));
}

export function formatDate(date: Date | string | null | undefined, timeZone?: string | null): string {
  if (!date) return "—";
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: safeTimeZone(timeZone),
  }).format(value);
}

export function formatDateTime(date: Date | string | null | undefined, timeZone?: string | null): string {
  if (!date) return "—";
  const value = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: safeTimeZone(timeZone),
  }).format(value);
}

export function formatTime(date: Date | string, timeZone?: string | null): string {
  const value = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: safeTimeZone(timeZone),
  }).format(value);
}

export function greetingForHour(date: Date = new Date(), timeZone?: string | null): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: safeTimeZone(timeZone) }).format(
      date,
    ),
  );
  if (hour < 5) return "Still awake";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function timeAgo(date: Date | string, now: Date = new Date()): string {
  const value = date instanceof Date ? date : new Date(date);
  const seconds = Math.floor((now.getTime() - value.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

export function countdownLabel(days: number): string {
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 30) return `In ${days} days`;
  const months = Math.round(days / 30);
  return `In about ${months} month${months === 1 ? "" : "s"}`;
}

export function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, (month ?? 1) - 1, 1)),
  );
}

export function monthKeyOf(dayKey: string): string {
  return dayKey.slice(0, 7);
}

/** Calendar grid (6 weeks, Monday first) for a month key, tagged with activity. */
export function calendarGrid(monthKey: string, activity: Set<string>) {
  const [year, month] = monthKey.split("-").map(Number);
  const first = new Date(Date.UTC(year, (month ?? 1) - 1, 1));
  const firstWeekday = (first.getUTCDay() + 6) % 7; // Monday = 0
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - firstWeekday);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    const key = day.toISOString().slice(0, 10);
    return {
      key,
      dayOfMonth: day.getUTCDate(),
      inMonth: day.getUTCMonth() === (month ?? 1) - 1,
      isActive: activity.has(key),
      isToday: key === toDayKey(new Date()),
    };
  });
}

/** GitHub-style contribution window ending today, week columns of 7 days. */
export function heatmapWeeks(dayKeys: Set<string>, days = 371, timeZone?: string | null) {
  const endKey = todayKey(timeZone);
  const startKey = shiftDayKey(endKey, -(days - 1));
  const pad = (dayKeyToDate(startKey).getUTCDay() + 6) % 7;
  const firstKey = shiftDayKey(startKey, -pad);
  const total = daysBetweenKeys(firstKey, endKey) + 1;
  const flats = Array.from({ length: total }, (_, index) => {
    const key = shiftDayKey(firstKey, index);
    return { key, active: dayKeys.has(key), future: key > endKey };
  });
  const weeks: (typeof flats)[] = [];
  for (let i = 0; i < flats.length; i += 7) weeks.push(flats.slice(i, i + 7));
  return weeks;
}
