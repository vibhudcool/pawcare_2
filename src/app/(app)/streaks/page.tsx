import { CalendarCheck, Flame, Heart, History } from "lucide-react";
import type { Metadata } from "next";

import { ActivityAreaChart } from "@/components/shared/charts";
import { StreakHeatmap } from "@/components/shared/heatmap";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { shiftDayKey, todayKey } from "@/lib/dates";
import { heatmapWeeks } from "@/lib/dates";
import { monthlyConsistency } from "@/services/streak.service";
import { requireCouple } from "@/lib/session";
import { displayName, pluralize } from "@/lib/utils";
import { getCoupleStreakSummary, getStreakSummary, roomWritingDays, writingDays } from "@/services/streak.service";

export const metadata: Metadata = { title: "Streaks" };
export const dynamic = "force-dynamic";

export default async function StreaksPage() {
  const { user, room, profile, partner } = await requireCouple();
  const timezone = room.timezone || profile.timezone;
  const today = todayKey(timezone);

  const [myStreak, partnerStreak, coupleStreak, days, partnerDays, roomDays] = await Promise.all([
    getStreakSummary(user.id, timezone),
    getStreakSummary(partner.user.id, timezone),
    getCoupleStreakSummary(room._id, timezone),
    writingDays(user.id),
    writingDays(partner.user.id),
    roomWritingDays(room._id, shiftDayKey(today, -29)),
  ]);

  const myDaySet = new Set(days);
  const weeks = heatmapWeeks(myDaySet, 371, timezone);
  const monthKey = today.slice(0, 7);
  const consistency = monthlyConsistency(days, monthKey, today);
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  const last30 = [...new Set(days.filter((day) => day >= shiftDayKey(today, -29)))].length;
  const last30Chart = Array.from({ length: 30 }, (_, index) => {
    const dayKey = shiftDayKey(today, -(29 - index));
    const writers = roomDays[dayKey]?.length ?? 0;
    return { label: dayKey.slice(8, 10), value: writers };
  });
  const milestoneTarget = Math.max(30, Math.ceil((myStreak.current + 1) / 30) * 30);
  const partnerMilestoneTarget = Math.max(30, Math.ceil((partnerStreak.current + 1) / 30) * 30);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Streaks"
        title="Showing up, day after day"
        description="A day counts when you publish at least one entry. Drafts never count, multiple entries in a day count once, and everything is calculated on the server from trusted timestamps in your couple timezone."
        actions={<Badge variant="default" className="gap-1 py-1.5"><Flame className="size-3" /> {today}</Badge>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Your current streak"
          value={`${myStreak.current}d`}
          hint={myStreak.wroteToday ? "Written today" : "Write today to keep it alive"}
          icon={Flame}
          accent="amber"
        />
        <StatCard
          label={`${partnerName}'s streak`}
          value={`${partnerStreak.current}d`}
          hint={partnerStreak.wroteToday ? "Written today" : "Not written today yet"}
          icon={Heart}
          accent="rose"
        />
        <StatCard
          label="Couple streak"
          value={`${coupleStreak.current}d`}
          hint={`Both wrote on the same day · best ${coupleStreak.longest}`}
          icon={Heart}
          accent="lavender"
        />
        <StatCard
          label="Total writing days"
          value={myStreak.totalWritingDays}
          hint={`${myStreak.totalPublished} published pages`}
          icon={History}
          accent="emerald"
        />
      </div>

      <div className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="display text-base font-semibold text-ink">Your contribution map</h2>
            <p className="text-[12px] text-muted">Last 12 months · {days.length} writing days</p>
          </div>
          <Badge variant="outline" className="gap-1">
            <Flame className="size-3" /> longest {myStreak.longest} days
          </Badge>
        </div>
        <div className="mt-4">
          <StreakHeatmap weeks={weeks} today={today} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="surface-card p-5">
          <h2 className="display text-base font-semibold text-ink">This month</h2>
          <div className="mt-3 flex items-end justify-between">
            <p className="display text-3xl font-semibold text-ink">{consistency}%</p>
            <p className="text-[12px] text-muted">{last30} days written in the last 30</p>
          </div>
          <Progress value={consistency} className="mt-3" />
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            Monthly consistency compares your writing days to the days elapsed in the month.
          </p>
          <div className="mt-4 space-y-3 border-t border-[var(--line)] pt-4">
            <div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-muted">Next celebration</span>
                <span className="font-medium text-ink">{milestoneTarget} days</span>
              </div>
              <Progress value={(myStreak.current / milestoneTarget) * 100} className="mt-1.5" />
            </div>
            <div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-muted">{partnerName}&apos;s next celebration</span>
                <span className="font-medium text-ink">{partnerMilestoneTarget} days</span>
              </div>
              <Progress value={(partnerStreak.current / partnerMilestoneTarget) * 100} className="mt-1.5" barClassName="bg-lavender-300" />
            </div>
          </div>
        </div>

        <div className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <CalendarCheck className="size-4 text-rose-500" /> Both of you, last 30 days
          </h2>
          <div className="mt-3">
            <ActivityAreaChart data={last30Chart} />
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            The couple streak only grows on days when both of you publish something — 0 writers, 1 writer, or both.
          </p>
        </div>
      </div>

      <div className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">How streaks are calculated</h2>
        <ul className="mt-3 grid gap-2 text-[12.5px] leading-relaxed text-muted sm:grid-cols-2">
          <li>· Publishing at least one valid entry on a calendar day increases your streak.</li>
          <li>· Multiple entries on the same day count as one writing day.</li>
          <li>· Drafts never count — only published pages.</li>
          <li>· Missing a calendar day resets the current streak to 1 on your next write.</li>
          <li>· Your longest streak is kept forever, even after a reset.</li>
          <li>· Day boundaries use your couple timezone ({timezone}), from server time.</li>
          <li>· Backdating is impossible: the day key comes from the trusted publish timestamp.</li>
          <li>· Every {pluralize(30, "consecutive day")} triggers a full-screen celebration.</li>
        </ul>
      </div>
    </div>
  );
}
