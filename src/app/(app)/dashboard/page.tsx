import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  Flame,
  Heart,
  Images,
  MailOpen,
  MessageCircleHeart,
  PenLine,
  Smile,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AffectionPanel } from "@/components/dashboard/affection-panel";
import { MoodPill, SectionCard, StreakPill } from "@/components/shared/misc";
import { StatCard } from "@/components/shared/stat-card";
import { CoupleAvatars } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RARITY_STYLES } from "@/lib/constants";
import {
  greetingForHour,
  nextAnnualOccurrence,
  relationshipDuration,
  romanticLineSafe,
  timeAgo,
  todayKey,
} from "@/lib/dashboard-helpers";
import { requireCouple } from "@/lib/session";
import { cn, displayName, pluralize, truncate } from "@/lib/utils";
import { achievementGallery, listUnlocked } from "@/services/achievements.service";
import { buildCountdowns, listSpecialEvents } from "@/services/calendar.service";
import { diaryStats, recentEntries } from "@/services/diary.service";
import { listFutureLetters } from "@/services/letters.service";
import { recentMemories } from "@/services/memories.service";
import { partnerLatestSharedMood, todayMood } from "@/services/mood.service";
import { todayQuestionState } from "@/services/questions.service";
import { getCoupleStreakSummary, getStreakSummary } from "@/services/streak.service";

const QUICK_ACTIONS = [
  { href: "/diary/new", label: "Write today", hint: "One line is enough", icon: PenLine },
  { href: "/memories", label: "Add a memory", hint: "Keep a moment", icon: Images },
  { href: "/letters", label: "Seal a letter", hint: "For a future day", icon: MailOpen },
  { href: "/mood", label: "Log a mood", hint: "How you feel now", icon: Smile },
  { href: "/daily-question", label: "Answer together", hint: "Today's question", icon: MessageCircleHeart },
] as const;

export const metadata: Metadata = { title: "Our home" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { user, profile, room, partner, partnerId } = await requireCouple();
  const timezone = room.timezone || profile.timezone;

  const [myStreak, coupleStreak, partnerMood, myMood, stats, entries, memories, events, question, gallery, futureLetters] =
    await Promise.all([
      getStreakSummary(user.id, timezone),
      getCoupleStreakSummary(room._id, timezone),
      partnerLatestSharedMood(room, user.id),
      todayMood(user.id, timezone),
      diaryStats(room, user.id),
      recentEntries(room, user.id, 3),
      recentMemories(room, 3),
      listSpecialEvents(room),
      todayQuestionState(room, user.id, timezone),
      achievementGallery({ userId: user.id, room, timezone }),
      listFutureLetters(room, user.id),
    ]);

  const [partnerStreak, unlocked] = await Promise.all([getStreakSummary(partnerId, timezone), listUnlocked(user.id)]);
  void unlocked;

  const countdowns = buildCountdowns({
    events,
    relationshipStartDate: room.relationshipStartDate ?? profile.relationshipStartDate,
    anniversaryDate: room.anniversaryDate ?? profile.anniversaryDate,
    myBirthday: profile.dateOfBirth,
    partnerBirthday: partner.profile?.dateOfBirth,
    timezone,
  }).slice(0, 4);

  const start = room.relationshipStartDate ?? profile.relationshipStartDate ?? null;
  const duration = start ? relationshipDuration(start) : null;
  const birthday = profile.dateOfBirth ? nextAnnualOccurrence(profile.dateOfBirth, timezone) : null;
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");
  const myName = displayName(profile, "you");
  const sealedLetters = futureLetters.filter((letter) => letter.locked).length;
  const readyLetters = futureLetters.filter((letter) => !letter.locked && !letter.opened).length;
  const featured = gallery.items.find((item) => item.code === profile.featuredAchievement) ?? null;
  const latestAchievements = gallery.items.filter((item) => item.unlocked).slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="surface-card relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-rose-200/40 blur-3xl dark:bg-rose-300/10" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <CoupleAvatars
              us={{ name: myName, src: profile.avatarUrl }}
              them={{ name: partnerName, src: partner.profile?.avatarUrl ?? partner.user.image }}
              size="lg"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-500">
                {greetingForHour(new Date(), timezone).toLowerCase()}, {myName}
              </p>
              <h1 className="display mt-1 text-2xl font-semibold leading-tight text-ink sm:text-3xl">
                {myName} <span className="text-rose-400">&amp;</span> {partnerName}
              </h1>
              <p className="mt-1 text-[12.5px] text-muted">
                {room.relationshipNickname ? `“${room.relationshipNickname}” · ` : ""}
                {duration
                  ? `${duration.years} years, ${duration.months} months, ${duration.days} days together`
                  : "Add your relationship start date in Settings"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="gap-1.5 py-1.5">
              <Heart className="size-3 fill-current" />
              {duration ? `${duration.totalDays} days together` : "Together"}
            </Badge>
            {featured && (
              <Badge className={cn("gap-1.5 py-1.5", RARITY_STYLES[featured.rarity].chip)}>
                <Trophy className="size-3" /> {featured.name}
              </Badge>
            )}
          </div>
        </div>
        <p className="hand mt-5 text-[15px] text-deeprose dark:text-rose-200">
          {romanticLineSafe(myName.length + new Date().getDate())}
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="surface-card group flex items-center gap-3 px-4 py-3 transition hover:-translate-y-0.5 hover:border-rose-300/70 dark:hover:border-rose-500/40"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-200">
              <action.icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-tight">{action.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{action.hint}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Your streak"
          value={`${myStreak.current}d`}
          hint={myStreak.wroteToday ? "Written today — keep it alive" : "Nothing published today yet"}
          icon={Flame}
          accent="amber"
        />
        <StatCard
          label="Couple streak"
          value={`${coupleStreak.current}d`}
          hint={coupleStreak.activeToday ? "Both of you wrote today" : "Both of you must write today"}
          icon={Heart}
          accent="rose"
        />
        <StatCard
          label="Pages written"
          value={stats.mine}
          hint={`${stats.drafts} draft${stats.drafts === 1 ? "" : "s"} waiting`}
          icon={BookHeart}
          accent="lavender"
        />
        <StatCard
          label={`${partnerName}'s streak`}
          value={`${partnerStreak.current}d`}
          hint={partnerStreak.wroteToday ? "Written today" : "Not written today yet"}
          icon={Sparkles}
          accent="emerald"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-5">
          <SectionCard
            title="Today's page"
            description={`${todayKey(timezone)} · your diary day in ${timezone}`}
            icon={<PenLine className="size-4 text-rose-500" />}
            action={{ href: "/diary", label: "All entries" }}
          >
            {myStreak.wroteToday ? (
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/5">
                <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
                  You&apos;ve written today. {myStreak.current} days in a row.
                </p>
                <p className="mt-1 text-[12.5px] text-emerald-800/80 dark:text-emerald-300/80">
                  A second entry today still counts as one writing day — nothing wasted.
                </p>
                <div className="mt-3 flex gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/diary/new">Write another</Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link href="/streaks">See my heatmap</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-rose-200/70 bg-rose-50/60 p-4 dark:border-rose-300/20 dark:bg-rose-300/5">
                <p className="text-sm font-medium text-ink">A blank page is waiting for today.</p>
                <p className="mt-1 text-[12.5px] text-muted">
                  Even one line keeps the streak alive. Drafts don&apos;t count — publish when it feels ready.
                </p>
                <Button asChild size="sm" className="mt-3">
                  <Link href="/diary/new">
                    Write today&apos;s page <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
            )}

            {entries.length > 0 && (
              <ul className="mt-4 space-y-2">
                {entries.map((entry) => (
                  <li key={entry._id}>
                    <Link
                      href={`/diary/${entry._id}`}
                      className="flex items-center gap-3 rounded-2xl border border-[var(--line)] px-3.5 py-2.5 transition-colors hover:border-rose-200 hover:bg-rose-50/40 dark:hover:bg-white/5"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-rose-100/70 text-deeprose dark:bg-rose-300/10 dark:text-rose-200">
                        <BookHeart className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">{entry.title}</span>
                        <span className="block truncate text-[11.5px] text-muted">
                          {entry.visibility === "shared" ? "Shared" : "Private"} ·{" "}
                          {entry.publishedAt ? timeAgo(entry.publishedAt) : "draft"}
                        </span>
                      </span>
                      {entry.mood && <MoodPill mood={entry.mood} />}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <div className="grid gap-5 sm:grid-cols-2">
            <SectionCard
              title="Daily question"
              icon={<MessageCircleHeart className="size-4 text-rose-500" />}
              action={{ href: "/daily-question", label: "Answer" }}
            >
              {question ? (
                <div className="space-y-3">
                  <p className="diary-prose text-[14px] leading-snug text-ink">{question.question.question}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-full", question.myAnswer ? "bg-emerald-500" : "bg-[var(--line)]")} />
                      You {question.myAnswer ? "answered" : "not answered"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={cn("size-2 rounded-full", question.partnerAnswer ? "bg-emerald-500" : "bg-[var(--line)]")}
                      />
                      {partnerName} {question.partnerAnswer ? "answered" : "not answered"}
                    </span>
                  </div>
                  {question.revealed ? (
                    <div className="space-y-2">
                      <p className="rounded-xl bg-rose-50/70 px-3 py-2 text-[12.5px] text-ink dark:bg-rose-300/5">
                        <span className="font-medium text-deeprose dark:text-rose-200">You:</span>{" "}
                        {truncate(question.myAnswer?.answer ?? "", 90)}
                      </p>
                      <p className="rounded-xl bg-lavender-50/70 px-3 py-2 text-[12.5px] text-ink dark:bg-lavender-300/5">
                        <span className="font-medium text-lavender-700 dark:text-lavender-200">{partnerName}:</span>{" "}
                        {truncate(question.partnerAnswer?.answer ?? "", 90)}
                      </p>
                    </div>
                  ) : (
                    <p className="rounded-xl bg-[var(--elevated)] px-3 py-2 text-[11.5px] leading-relaxed text-muted">
                      Both answers unlock only when you have both written yours.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[12.5px] text-muted">Today&apos;s question is being prepared.</p>
              )}
            </SectionCard>

            <SectionCard title="Moods" icon={<Smile className="size-4 text-rose-500" />} action={{ href: "/mood", label: "Track" }}>
              <div className="space-y-3">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-3">
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted">You today</p>
                  <div className="mt-1.5">
                    {myMood ? <MoodPill mood={myMood.mood} /> : <p className="text-[12.5px] text-muted">Not logged yet</p>}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-3">
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted">{partnerName} latest shared</p>
                  <div className="mt-1.5">
                    {partnerMood ? (
                      <div className="space-y-1">
                        <MoodPill mood={partnerMood.mood} />
                        {partnerMood.note && <p className="text-[11.5px] italic text-muted">“{truncate(partnerMood.note, 70)}”</p>}
                      </div>
                    ) : (
                      <p className="text-[12.5px] text-muted">Nothing shared yet</p>
                    )}
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>

          <SectionCard
            title="Recent memories"
            icon={<Images className="size-4 text-rose-500" />}
            action={{ href: "/memories", label: "Timeline" }}
          >
            {memories.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-6 text-center">
                <p className="text-[13px] text-muted">No memories yet — the first one is the sweetest.</p>
                <Button asChild size="sm" variant="soft" className="mt-3">
                  <Link href="/memories">Add a memory</Link>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                {memories.map((memory) => {
                  const image = memory.media.find((item) => item.kind === "image");
                  return (
                    <Link
                      key={memory._id}
                      href="/memories"
                      className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--elevated)]"
                    >
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={image.url}
                          alt={memory.title}
                          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span className="flex size-full items-center justify-center text-2xl">💞</span>
                      )}
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5 text-[10.5px] font-medium text-white">
                        {truncate(memory.title, 26)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard
            title="Countdowns"
            icon={<CalendarHeart className="size-4 text-rose-500" />}
            action={{ href: "/calendar", label: "Calendar" }}
          >
            {countdowns.length === 0 ? (
              <p className="text-[12.5px] text-muted">Add birthdays and anniversaries to see countdowns.</p>
            ) : (
              <ul className="space-y-2.5">
                {countdowns.map((countdown) => (
                  <li key={`${countdown.id}-${countdown.title}`} className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-100/70 text-[11px] font-semibold text-deeprose dark:bg-rose-300/10 dark:text-rose-200">
                      {countdown.daysRemaining}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ink">{countdown.title}</p>
                      <p className="text-[11px] text-muted">
                        {countdown.daysRemaining === 0 ? "Today!" : `in ${pluralize(countdown.daysRemaining, "day")}`}
                        {countdown.yearsCount && countdown.yearsCount > 0 ? ` · ${countdown.yearsCount} years` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {birthday?.isToday && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 dark:bg-amber-300/10 dark:text-amber-200">
                It&apos;s your birthday today. Happy birthday, {myName}.
              </p>
            )}
          </SectionCard>

          <SectionCard
            title="Achievements"
            icon={<Trophy className="size-4 text-rose-500" />}
            action={{ href: "/achievements", label: "Gallery" }}
          >
            <div className="flex items-baseline justify-between">
              <p className="display text-2xl font-semibold text-ink">
                {gallery.unlockedCount}
                <span className="text-sm font-normal text-muted"> / {gallery.totalCount}</span>
              </p>
              <StreakPill days={myStreak.longest} label="day best" />
            </div>
            <Progress value={(gallery.unlockedCount / Math.max(1, gallery.totalCount)) * 100} className="mt-3" />
            <ul className="mt-4 space-y-2">
              {latestAchievements.length === 0 && (
                <li className="text-[12.5px] text-muted">Publish your first entry to unlock The First Page.</li>
              )}
              {latestAchievements.map((item) => (
                <li key={item.code} className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-xl ring-1",
                      RARITY_STYLES[item.rarity].ring,
                      RARITY_STYLES[item.rarity].chip,
                    )}
                  >
                    <Trophy className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium text-ink">{item.name}</p>
                    <p className="text-[10.5px] uppercase tracking-wide text-muted">{RARITY_STYLES[item.rarity].label}</p>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Letters" icon={<MailOpen className="size-4 text-rose-500" />} action={{ href: "/letters", label: "Open" }}>
            <div className="space-y-2 text-[12.5px] text-muted">
              <p>
                <span className="font-medium text-ink">{sealedLetters}</span> sealed letter
                {sealedLetters === 1 ? "" : "s"} waiting for the right day
              </p>
              {readyLetters > 0 && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-rose-800 dark:bg-rose-300/5 dark:text-rose-200">
                  {readyLetters} letter{readyLetters === 1 ? "" : "s"} just unlocked — ready to read.
                </p>
              )}
              <Button asChild size="sm" variant="secondary" className="w-full">
                <Link href="/letters">Write a future letter</Link>
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="A little affection" icon={<Heart className="size-4 text-rose-500" />}>
            <AffectionPanel partnerName={partnerName} />
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Sent privately to {partnerName}. Nobody else is notified, ever.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
