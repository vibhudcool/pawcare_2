import { Film, Heart, Images, PenLine, Sparkles, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MOOD_OPTIONS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { cn } from "@/lib/utils";
import { availableYears, buildRewind } from "@/services/rewind.service";
import { getProfile } from "@/services/profiles.service";

export const metadata: Metadata = { title: "Yearly rewind" };
export const dynamic = "force-dynamic";

export default async function RewindPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const { user, room, profile } = await requireCouple();
  const params = await searchParams;

  const joinedYear = Number(new Date(profile.createdAt).getUTCFullYear());
  const years = availableYears(joinedYear);
  const year = params.year && years.includes(Number(params.year)) ? Number(params.year) : years[0];

  const rewind = await buildRewind({ room, userId: user.id, profile: await getProfile(user.id), year });
  const topMood = rewind.stats.topMood ? MOOD_OPTIONS.find((option) => option.value === rewind.stats.topMood) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Rewind"
        title={`${rewind.year}, in your own words`}
        description="A recap built only from your own pages and the shared ones you were allowed to read. Private entries never appear — not in yours, and not in theirs."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {years.map((option) => (
              <Link
                key={option}
                href={`/rewind?year=${option}`}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                  option === rewind.year
                    ? "border-transparent bg-deeprose text-white"
                    : "border-[var(--line)] text-muted hover:text-ink",
                )}
              >
                {option}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pages written" value={rewind.stats.diaries} icon={PenLine} hint={`${rewind.stats.sharedDiaries} shared`} />
        <StatCard label="Memories" value={rewind.stats.memories} icon={Images} accent="lavender" hint="Kept this year" />
        <StatCard label="Letters" value={rewind.stats.letters} icon={Heart} accent="rose" hint="Sealed for later" />
        <StatCard label="Longest streak" value={`${rewind.stats.longestStreak}d`} icon={Trophy} accent="amber" hint="Best run of the year" />
      </div>

      <div className="space-y-4">
        {rewind.slides.map((slide, index) => (
          <section
            key={slide.id}
            className={cn(
              "surface-card relative overflow-hidden p-6 sm:p-8",
              index === 0 && "bg-gradient-to-br from-rose-50 via-lavender-50/70 to-rose-50 dark:from-rose-300/10 dark:via-lavender-300/10 dark:to-rose-300/5",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-[10.5px] uppercase tracking-[0.2em] text-rose-500">{slide.eyebrow}</p>
                <h2 className="display mt-1.5 text-xl font-semibold leading-snug text-ink sm:text-2xl">{slide.headline}</h2>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{slide.detail}</p>
              </div>
              {slide.value && (
                <span className="display text-4xl font-semibold text-rose-300/80 dark:text-rose-200/40">{slide.value}</span>
              )}
            </div>
          </section>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <Sparkles className="size-4 text-rose-500" /> Your most-written pages
          </h2>
          <ul className="mt-3 space-y-2.5">
            {rewind.topEntries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3">
                <Link href={`/diary/${entry.id}`} className="min-w-0 truncate text-[13px] font-medium text-ink hover:text-deeprose">
                  {entry.title}
                </Link>
                <span className="shrink-0 text-[11px] text-muted">{formatDate(entry.dayKey)}</span>
              </li>
            ))}
            {rewind.topEntries.length === 0 && <li className="text-[12.5px] text-muted">No published pages this year yet.</li>}
          </ul>
        </div>

        <div className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <Heart className="size-4 text-rose-500" /> The shape of the year
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 text-[12.5px]">
            {[
              { label: "Days together", value: rewind.stats.daysTogether },
              { label: "Moods shared", value: rewind.stats.moods },
              { label: "Questions answered", value: rewind.stats.questions },
              { label: "Achievements", value: rewind.stats.achievements },
              { label: "Dreams lived", value: rewind.stats.bucketCompleted },
              { label: "Top mood", value: topMood ? `${topMood.emoji} ${topMood.label}` : "—" },
            ].map((item) => (
              <li key={item.label} className="rounded-xl bg-[var(--elevated)]/70 p-3">
                <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
                <p className="mt-0.5 font-medium text-ink">{item.value}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {rewind.favoriteMemories.length > 0 && (
        <section className="space-y-3">
          <h2 className="display text-base font-semibold text-ink">Favourite memories of {rewind.year}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rewind.favoriteMemories.map((memory) => (
              <div key={memory._id} className="polaroid">
                <div className="aspect-[4/3] overflow-hidden rounded-sm bg-rose-50 dark:bg-rose-300/5">
                  {memory.media[0]?.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={memory.media[0].url} alt={memory.title} className="size-full object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-3xl">💞</span>
                  )}
                </div>
                <p className="hand mt-2 truncate text-[15px] text-ink">{memory.title}</p>
                <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">{formatDate(memory.date)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-4">
        <p className="flex items-center gap-2 text-[12px] text-muted">
          <Film className="size-4" /> Your rewind is private. Nothing here is shared publicly or posted anywhere.
        </p>
        <div className="flex gap-2">
          <Badge variant="outline">{rewind.stats.diaries + rewind.stats.memories} moments</Badge>
          <Button asChild size="sm" variant="secondary">
            <Link href="/streaks">See your streaks</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
