import { ArrowRight, CalendarDays, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { MoodPill } from "@/components/shared/misc";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDayKey, todayKey } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { truncate } from "@/lib/utils";
import { onThisDayEntries } from "@/services/diary.service";
import { memoriesThisDay } from "@/services/memories.service";

export const metadata: Metadata = { title: "On this day" };
export const dynamic = "force-dynamic";

export default async function OnThisDayPage() {
  const { user, room, profile, partner } = await requireCouple();
  const timezone = room.timezone || profile.timezone;
  const today = todayKey(timezone);
  const monthDay = today.slice(5);
  const currentYear = Number(today.slice(0, 4));

  const [entries, memories] = await Promise.all([
    onThisDayEntries(room, user.id, monthDay, currentYear),
    memoriesThisDay(room, monthDay, currentYear),
  ]);

  const years = [...new Set(entries.map((entry) => entry.dayKey.slice(0, 4)))].sort().reverse();
  const names: Record<string, string> = {
    [user.id]: "You",
    [partner.user.id]: partner.profile?.fullName ?? partner.user.name,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="On this day"
        title={`${formatDayKey(today)} — but in another year`}
        description="Everything you two wrote or photographed on today's date in previous years, pulled up automatically."
        actions={<Badge variant="outline" className="gap-1"><CalendarDays className="size-3" /> {monthDay}</Badge>}
      />

      {entries.length === 0 && memories.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Nothing from this day — yet"
          description="Your first “on this day” arrives a year from today. Keep writing and it will be waiting."
          action={
            <Button asChild>
              <Link href="/diary/new">Write today&apos;s page</Link>
            </Button>
          }
        />
      ) : (
        <>
          {years.map((year) => (
            <section key={year} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="display text-lg font-semibold text-ink">{year}</h2>
                <span className="text-[11.5px] text-muted">
                  {currentYear - Number(year)} {currentYear - Number(year) === 1 ? "year" : "years"} ago today
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {entries
                  .filter((entry) => entry.dayKey.startsWith(year))
                  .map((entry) => (
                    <Link
                      key={entry._id}
                      href={`/diary/${entry._id}`}
                      className="surface-card group p-4 transition-all hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-lift"
                    >
                      <div className="flex items-center gap-1.5">
                        <Badge variant={entry.visibility === "shared" ? "default" : "neutral"}>{entry.visibility}</Badge>
                        {entry.mood && <MoodPill mood={entry.mood} />}
                        <span className="ml-auto text-[10.5px] text-muted">{names[entry.authorId] ?? "Someone"}</span>
                      </div>
                      <p className="display mt-2 text-[15px] font-semibold leading-snug text-ink">{entry.title}</p>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{truncate(entry.plainText, 160)}</p>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-deeprose dark:text-rose-200">
                        Read it again <ArrowRight className="size-3" />
                      </span>
                    </Link>
                  ))}
              </div>
            </section>
          ))}

          {memories.length > 0 && (
            <section className="space-y-3">
              <h2 className="display text-lg font-semibold text-ink">Photos from this day</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {memories.map((memory) => (
                  <Link key={memory._id} href="/memories" className="polaroid block">
                    <div className="aspect-[4/3] overflow-hidden rounded-sm bg-rose-50 dark:bg-rose-300/5">
                      {memory.media[0]?.kind === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={memory.media[0].url} alt={memory.title} className="size-full object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center text-3xl">📷</span>
                      )}
                    </div>
                    <p className="hand mt-2 truncate text-[15px] text-ink">{memory.title}</p>
                    <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      {new Date(memory.date).getUTCFullYear()}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
