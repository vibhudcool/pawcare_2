import { Heart, HeartPulse, Info, Sparkles } from "lucide-react";
import type { Metadata } from "next";

import { MoodPicker } from "@/components/engagement/mood-picker";
import { MoodBarChart, MoodLineChart } from "@/components/shared/charts";
import { MoodPill } from "@/components/shared/misc";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { MOOD_OPTIONS, moodMeta } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import {
  mostFrequentMood,
  moodDistribution,
  moodHistory,
  moodScore,
  partnerLatestSharedMood,
  toChartSeries,
  todayMood,
} from "@/services/mood.service";

export const metadata: Metadata = { title: "Mood" };
export const dynamic = "force-dynamic";

export default async function MoodPage() {
  const { user, room, profile, partner } = await requireCouple();
  const timezone = room.timezone || profile.timezone;

  const [today, history, partnerMood] = await Promise.all([
    todayMood(user.id, timezone),
    moodHistory(user.id, 60),
    partnerLatestSharedMood(room, user.id),
  ]);

  const series = toChartSeries(history.slice(-30), 30);
  const distribution = moodDistribution(history);
  const frequent = mostFrequentMood(history);
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");
  const last7 = history.slice(-7);
  const average = last7.length
    ? (last7.reduce((total, entry) => total + moodScore(entry.mood), 0) / last7.length).toFixed(1)
    : "—";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mood"
        title="How today actually felt"
        description="A private check-in, not a diagnosis. Nothing here is used for assessment, and private moods stay invisible to everyone else."
        actions={today ? <MoodPill mood={today.mood} /> : <Badge variant="outline">Not logged today</Badge>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Days logged" value={history.length} icon={HeartPulse} hint="Last 60 days" />
        <StatCard
          label="Most frequent"
          value={frequent ? MOOD_OPTIONS.find((option) => option.value === frequent)?.label ?? "—" : "—"}
          icon={Sparkles}
          accent="lavender"
          hint="Your baseline lately"
        />
        <StatCard label="7-day average" value={average} icon={HeartPulse} accent="amber" hint="Out of 5" />
        <StatCard
          label={`${partnerName} right now`}
          value={partnerMood ? MOOD_OPTIONS.find((option) => option.value === partnerMood.mood)?.label ?? "—" : "—"}
          icon={Heart}
          accent="rose"
          hint={partnerMood ? "Shared with you" : "Nothing shared yet"}
        />
      </div>

      <div className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">Today&apos;s check-in</h2>
        <p className="mb-4 mt-0.5 text-[12px] text-muted">
          {today ? `You logged ${moodMeta(today.mood)?.label.toLowerCase() ?? "a mood"} today — update it below if things changed.` : "Pick whatever is closest. There is no wrong answer."}
        </p>
        <MoodPicker
          initialMood={today?.mood ?? null}
          initialNote={today?.note ?? ""}
          initialVisibility={today?.visibility ?? "shared"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="surface-card p-5">
          <h2 className="display text-base font-semibold text-ink">Last 30 days</h2>
          <div className="mt-3">
            <MoodLineChart data={series.map((point) => ({ label: point.label, value: point.value }))} />
          </div>
          <p className="mt-2 text-[11.5px] text-muted">Higher is lighter. Gaps are days you did not log.</p>
        </div>
        <div className="surface-card p-5">
          <h2 className="display text-base font-semibold text-ink">Where you have been</h2>
          <div className="mt-3">
            {distribution.length ? (
              <MoodBarChart
                data={distribution.map((item) => ({
                  mood: MOOD_OPTIONS.find((option) => option.value === item.mood)?.label ?? item.mood,
                  count: item.count,
                }))}
              />
            ) : (
              <p className="py-12 text-center text-[12.5px] text-muted">Log a few days to see your patterns.</p>
            )}
          </div>
        </div>
      </div>

      <div className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">Recent check-ins</h2>
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {history.slice(-14).reverse().map((entry) => (
            <li key={entry._id} className="flex items-start gap-3 py-2.5">
              <span className="text-lg" aria-hidden="true">
                {moodMeta(entry.mood)?.emoji ?? "🙂"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium text-ink">
                  {formatDate(entry.dayKey)}{" "}
                  <span className="font-normal text-muted">
                    · {moodMeta(entry.mood)?.label ?? entry.mood} · {entry.visibility}
                  </span>
                </p>
                {entry.note && <p className="text-[12px] text-muted">{entry.note}</p>}
              </div>
            </li>
          ))}
          {history.length === 0 && <li className="py-3 text-[12.5px] text-muted">Nothing logged yet.</li>}
        </ul>
      </div>

      <p className="flex items-start gap-2 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-3 text-[11.5px] leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Mood tracking here is a shared journal, not a medical or diagnostic tool. If you are struggling, please talk to
        someone you trust or a professional — Between Us is not a substitute for care.
      </p>
    </div>
  );
}
