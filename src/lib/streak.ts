import { daysBetweenKeys, shiftDayKey } from "@/lib/dates";

/** Pure streak engine — no I/O, so it is fully unit tested.
 *
 * Rules (from the product spec):
 *  - one valid published entry per calendar day counts once;
 *  - drafts never count;
 *  - a missed calendar day resets the current streak to 1 on the next write;
 *  - the longest streak is preserved forever;
 *  - day keys are resolved in the couple's agreed timezone from server time.
 */

export type StreakState = {
  current: number;
  longest: number;
  lastDayKey: string | null;
};

export type StreakUpdate = StreakState & {
  dayCounted: boolean;
  reset: boolean;
  milestone: number | null;
};

export const MILESTONE_INTERVAL = 30;

export function milestoneFor(streakLength: number): number | null {
  if (streakLength < MILESTONE_INTERVAL) return null;
  if (streakLength % MILESTONE_INTERVAL !== 0) return null;
  return streakLength;
}

export function applyWritingDay(state: StreakState, dayKey: string): StreakUpdate {
  if (state.lastDayKey === dayKey) {
    return { ...state, dayCounted: false, reset: false, milestone: null };
  }

  let current: number;
  let reset = false;

  if (!state.lastDayKey) {
    current = 1;
  } else {
    const gap = daysBetweenKeys(state.lastDayKey, dayKey);
    if (gap === 1) {
      current = state.current + 1;
    } else if (gap <= 0) {
      // A backdated entry can never increase a streak.
      return { ...state, dayCounted: false, reset: false, milestone: null };
    } else {
      current = 1;
      reset = true;
    }
  }

  const longest = Math.max(state.longest, current);
  return {
    current,
    longest,
    lastDayKey: dayKey,
    dayCounted: true,
    reset,
    milestone: milestoneFor(current),
  };
}

/** A streak is only "alive" if the last writing day is today or yesterday;
 * otherwise the UI shows 0 without mutating stored history. */
export function effectiveStreak(state: StreakState, todayKey: string): number {
  if (!state.lastDayKey || state.current <= 0) return 0;
  const gap = daysBetweenKeys(state.lastDayKey, todayKey);
  if (gap === 0 || gap === 1) return state.current;
  return 0;
}

/** Rebuilds a streak from an unordered set of distinct writing days. */
export function computeStreakFromDays(dayKeys: Iterable<string>): StreakState & { totalDays: number } {
  const sorted = [...new Set(dayKeys)].sort();
  let current = 0;
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of sorted) {
    if (previous && daysBetweenKeys(previous, key) === 1) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    previous = key;
  }
  current = run;
  return { current, longest, lastDayKey: previous, totalDays: sorted.length };
}

/** Writing days in a calendar month, used for "Perfect month" achievements. */
export function monthWritingDays(dayKeys: Iterable<string>, monthKey: string): number {
  return [...dayKeys].filter((key) => key.startsWith(monthKey)).length;
}

export function daysInMonth(monthKey: string): number {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isPerfectMonth(dayKeys: Iterable<string>, monthKey: string): boolean {
  const unique = new Set([...dayKeys].filter((key) => key.startsWith(monthKey)));
  return unique.size >= daysInMonth(monthKey);
}

/** The day the couple streak needs a nudge: yesterday, if nobody wrote. */
export function streakReminderDay(todayKey: string): string {
  return shiftDayKey(todayKey, -1);
}
