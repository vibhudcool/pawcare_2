import { BookHeart, CalendarDays, PenLine, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DiaryCard } from "@/components/diary/diary-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDayKey, monthKeyOf, monthLabel, todayKey } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { cn } from "@/lib/utils";
import { diaryCalendar, diaryStats, listDiaryEntries, type DiaryScope } from "@/services/diary.service";
import { MOOD_OPTIONS } from "@/lib/constants";

export const metadata: Metadata = { title: "My diary" };
export const dynamic = "force-dynamic";

const TABS: Array<{ key: DiaryScope; label: string }> = [
  { key: "mine", label: "My diary" },
  { key: "shared", label: "Shared" },
  { key: "favorites", label: "Favourites" },
  { key: "drafts", label: "Drafts" },
];

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; mood?: string; month?: string; page?: string }>;
}) {
  const { user, room, profile, partner } = await requireCouple();
  const params = await searchParams;
  const timezone = room.timezone || profile.timezone;
  const scope = (TABS.find((tab) => tab.key === params.tab)?.key ?? "mine") as DiaryScope;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const month = params.month ?? null;

  const [result, stats] = await Promise.all([
    listDiaryEntries(room, user.id, {
      scope,
      page,
      search: params.q ?? null,
      mood: (params.mood as never) ?? null,
      monthKey: month,
    }),
    diaryStats(room, user.id),
  ]);

  const monthStart = month ? `${month}-01` : todayKey(timezone).slice(0, 7) + "-01";
  const calendar = await diaryCalendar(room, user.id, monthStart, `${month ?? monthKeyOf(todayKey(timezone))}-31`);
  const activeDays = new Set(Object.keys(calendar));

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      tab: scope,
      q: params.q ?? undefined,
      mood: params.mood ?? undefined,
      month: month ?? undefined,
      page: undefined,
      ...overrides,
    };
    Object.entries(merged).forEach(([key, value]) => {
      if (value) search.set(key, String(value));
    });
    return `/diary?${search.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Diary"
        title="Your pages"
        description={`Days are counted in ${timezone}. Private pages stay entirely yours; shared pages are visible to ${partner.user.name}.`}
        actions={
          <Button asChild>
            <Link href="/diary/new">
              <PenLine className="size-4" /> Write today
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Published" value={stats.mine} icon={BookHeart} hint="Visible pages of yours" />
        <StatCard label="Shared" value={stats.sharedMine} icon={BookHeart} accent="lavender" hint="Readable by your partner" />
        <StatCard label="Favourites" value={stats.favorites} icon={BookHeart} accent="rose" hint="Pages you keep close" />
        <StatCard label="Drafts" value={stats.drafts} icon={PenLine} accent="amber" hint="Never counted in streaks" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-full border border-[var(--line)] bg-[var(--elevated)] p-1">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={buildHref({ tab: tab.key })}
              className={cn(
                "whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                scope === tab.key
                  ? "bg-[var(--surface)] text-deeprose shadow-sm dark:text-rose-200"
                  : "text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <form action="/diary" className="flex flex-1 gap-2 lg:max-w-md">
          <input type="hidden" name="tab" value={scope} />
          {month && <input type="hidden" name="month" value={month} />}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Search your entries…"
              className="h-10 w-full rounded-full border border-[var(--line)] bg-[var(--surface)] pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-rose-300 focus:outline-none"
            />
          </div>
          <select
            name="mood"
            defaultValue={params.mood ?? ""}
            className="h-10 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-[12.5px] text-ink focus:border-rose-300 focus:outline-none"
            aria-label="Filter by mood"
          >
            <option value="">Any mood</option>
            {MOOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.emoji} {option.label}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" variant="secondary" className="h-10">
            Filter
          </Button>
        </form>
      </div>

      <div className="surface-card flex flex-wrap items-center gap-2 p-3">
        <span className="inline-flex items-center gap-1.5 px-1 text-[11.5px] text-muted">
          <CalendarDays className="size-3.5" /> This month
        </span>
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: 31 }, (_, index) => {
            const day = String(index + 1).padStart(2, "0");
            const key = `${month ?? monthKeyOf(todayKey(timezone))}-${day}`;
            const written = activeDays.has(key);
            return (
              <Link
                key={key}
                href={buildHref({ month: monthKeyOf(key), page: "1" })}
                title={`${formatDayKey(key)}${written ? " — written" : ""}`}
                className={cn(
                  "flex size-7 items-center justify-center rounded-lg text-[10.5px] font-medium transition-colors",
                  written
                    ? "bg-rose-300/80 text-white"
                    : "bg-[var(--elevated)] text-muted hover:bg-rose-100/60 dark:hover:bg-white/10",
                )}
              >
                {index + 1}
              </Link>
            );
          })}
        </div>
        {month && (
          <Button asChild size="sm" variant="ghost" className="ml-auto h-7 text-[11px]">
            <Link href={buildHref({ month: undefined })}>Clear month</Link>
          </Button>
        )}
        <Badge variant="outline" className="ml-auto">
          {month ? monthLabel(month) : monthLabel(monthKeyOf(todayKey(timezone)))}
        </Badge>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          icon={BookHeart}
          title={scope === "drafts" ? "No drafts waiting" : "No pages here yet"}
          description={
            scope === "drafts"
              ? "Anything you start but don't publish is kept safely here — and never counts toward your streak."
              : "The first page is always the hardest. Write one honest line and the rest tends to follow."
          }
          action={
            <Button asChild>
              <Link href="/diary/new">Write your first page</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((entry) => (
              <DiaryCard
                key={entry._id}
                entry={entry}
                authorName={entry.authorId === user.id ? "You" : partner.user.name}
                showAuthor={scope === "shared"}
                href={entry.status === "draft" ? `/diary/${entry._id}/edit` : `/diary/${entry._id}`}
              />
            ))}
          </div>

          {result.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: result.totalPages }, (_, index) => index + 1).map((number) => (
                <Link
                  key={number}
                  href={buildHref({ page: String(number) })}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-[13px] font-medium transition-colors",
                    number === result.page
                      ? "bg-deeprose text-white"
                      : "border border-[var(--line)] text-muted hover:text-ink",
                  )}
                >
                  {number}
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
