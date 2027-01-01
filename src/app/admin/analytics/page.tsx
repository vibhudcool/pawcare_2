import type { Metadata } from "next";

import { ActivityAreaChart, GrowthBarChart } from "@/components/shared/charts";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/session";
import { activitySeries, dashboardStats, growthSeries } from "@/services/admin.service";
import { repo } from "@/lib/db";
import { COLLECTIONS } from "@/lib/db";
import type { DiaryEntry, MoodEntry, QuestionAnswer } from "@/types";

export const metadata: Metadata = { title: "Analytics" };

export default async function AdminAnalyticsPage() {
  await requireAdmin();
  const [stats, growth, activity] = await Promise.all([dashboardStats(), growthSeries(6), activitySeries(30)]);

  const [moods, answers, shared] = await Promise.all([
    repo<MoodEntry>(COLLECTIONS.moodEntry).count({}),
    repo<QuestionAnswer>(COLLECTIONS.questionAnswer).count({}),
    repo<DiaryEntry>(COLLECTIONS.diaryEntry).count({ visibility: "shared", status: "published" }),
  ]);

  const totalPublished = stats.diaryCount || 1;
  const sharedShare = Math.round((shared / totalPublished) * 100);
  const writers30 = activity.reduce((total, day) => total + day.writers, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Analytics</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Aggregated usage only. Nothing here can be traced back to the content of anyone&apos;s diary.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Published pages" value={stats.diaryCount} hint={`${sharedShare}% shared with a partner`} />
        <StatCard label="Memories kept" value={stats.memoryCount} accent="lavender" />
        <StatCard label="Moods logged" value={moods} accent="amber" />
        <StatCard label="Answers exchanged" value={answers} accent="emerald" />
      </div>

      <section className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="display text-base font-semibold text-ink">Writing activity, last 30 days</h2>
          <Badge variant="outline">{writers30} member-days</Badge>
        </div>
        <div className="mt-3">
          <ActivityAreaChart data={activity.map((day) => ({ label: day.label, value: day.writers }))} />
        </div>
      </section>

      <section className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">Growth and engagement</h2>
        <div className="mt-3">
          <GrowthBarChart data={growth.map((point) => ({ label: point.label, users: point.users, couples: point.couples, diaries: point.diaries }))} />
        </div>
      </section>

      <section className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">Retention snapshot</h2>
        <ul className="mt-3 grid gap-2 text-[12.5px] sm:grid-cols-2">
          <li className="flex justify-between rounded-xl bg-[var(--elevated)]/60 p-3">
            <span className="text-muted">Active this week</span>
            <span className="font-medium text-ink">{stats.activeThisWeek}</span>
          </li>
          <li className="flex justify-between rounded-xl bg-[var(--elevated)]/60 p-3">
            <span className="text-muted">New today</span>
            <span className="font-medium text-ink">{stats.newToday}</span>
          </li>
          <li className="flex justify-between rounded-xl bg-[var(--elevated)]/60 p-3">
            <span className="text-muted">Paired members</span>
            <span className="font-medium text-ink">{stats.activeRooms * 2}</span>
          </li>
          <li className="flex justify-between rounded-xl bg-[var(--elevated)]/60 p-3">
            <span className="text-muted">Achievements unlocked</span>
            <span className="font-medium text-ink">{stats.achievementCount}</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
