import { describe, expect, it } from "vitest";

import { applyWritingDay, computeStreakFromDays, effectiveStreak } from "@/lib/streak";
import { shiftDayKey, todayKey, toDayKey } from "@/lib/dates";

describe("streak maths", () => {
  it("starts a streak at 1 on the first writing day", () => {
    const result = applyWritingDay({ current: 0, longest: 0, lastDayKey: null }, "2026-01-01");
    expect(result.current).toBe(1);
    expect(result.longest).toBe(1);
  });

  it("ignores a second entry on the same day", () => {
    const base = applyWritingDay({ current: 0, longest: 0, lastDayKey: null }, "2026-01-01");
    const state = { current: base.current, longest: base.longest, lastDayKey: base.lastDayKey };
    const again = applyWritingDay(state, "2026-01-01");
    expect(again.current).toBe(1);
    expect(again.dayCounted).toBe(false);
  });

  it("extends on consecutive days and resets after a gap", () => {
    let state = { current: 0, longest: 0, lastDayKey: null as string | null };
    for (const day of ["2026-01-01", "2026-01-02", "2026-01-03"]) {
      const next = applyWritingDay(state, day);
      state = { current: next.current, longest: next.longest, lastDayKey: next.lastDayKey };
    }
    expect(state.current).toBe(3);
    const afterGap = applyWritingDay(state, "2026-01-06");
    expect(afterGap.current).toBe(1);
    expect(afterGap.longest).toBe(3);
  });

  it("emits 30-day milestones and keeps the longest run", () => {
    let state = { current: 0, longest: 0, lastDayKey: null as string | null };
    const milestones: number[] = [];
    for (let index = 0; index < 31; index += 1) {
      const next = applyWritingDay(state, shiftDayKey("2026-03-01", index));
      state = { current: next.current, longest: next.longest, lastDayKey: next.lastDayKey };
      if (next.milestone) milestones.push(next.milestone);
    }
    expect(state.current).toBe(31);
    expect(milestones).toEqual([30]);
  });

  it("computes historical streaks idempotently from a set of days", () => {
    const days = ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-07"];
    const first = computeStreakFromDays(days);
    const second = computeStreakFromDays([...days].reverse());
    expect(first).toEqual(second);
    expect(first.longest).toBe(3);
    expect(first.totalDays).toBe(4);
  });

  it("reports zero when today has not been written yet", () => {
    const today = todayKey("Asia/Kolkata");
    const yesterday = shiftDayKey(today, -1);
    expect(effectiveStreak({ current: 5, longest: 9, lastDayKey: yesterday }, today)).toBe(5);
    expect(effectiveStreak({ current: 5, longest: 9, lastDayKey: shiftDayKey(today, -3) }, today)).toBe(0);
  });

  it("derives day keys in the couple timezone, not UTC", () => {
    // 2026-01-01T19:00Z is already 2026-01-02 in Kolkata (UTC+5:30).
    expect(toDayKey(new Date("2026-01-01T19:00:00.000Z"), "Asia/Kolkata")).toBe("2026-01-02");
    expect(toDayKey(new Date("2026-01-01T19:00:00.000Z"), "UTC")).toBe("2026-01-01");
  });
});
