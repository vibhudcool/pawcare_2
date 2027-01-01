import { CalendarHeart, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EventDelete } from "@/components/engagement/event-delete";
import { EventForm } from "@/components/engagement/event-form";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { shiftDayKey, todayKey } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { buildCountdowns, listSpecialEvents, monthEventMap, relationshipMilestones } from "@/services/calendar.service";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

const TYPE_EMOJI: Record<string, string> = {
  anniversary: "💞",
  birthday: "🎂",
  date: "🌙",
  trip: "✈️",
  milestone: "🏁",
  custom: "✨",
};

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { user, room, profile, partner } = await requireCouple();
  const params = await searchParams;
  const timezone = room.timezone || profile.timezone;
  const today = todayKey(timezone);
  const monthKey = params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : today.slice(0, 7);

  const [events, eventMap, milestones] = await Promise.all([
    listSpecialEvents(room),
    monthEventMap(room, monthKey),
    relationshipMilestones(room.relationshipStartDate ?? profile.relationshipStartDate ?? null, timezone),
  ]);

  const countdowns = buildCountdowns({
    events,
    relationshipStartDate: room.relationshipStartDate ?? profile.relationshipStartDate ?? null,
    anniversaryDate: room.anniversaryDate ?? profile.anniversaryDate ?? null,
    myBirthday: profile.dateOfBirth ?? null,
    partnerBirthday: partner.profile?.dateOfBirth ?? null,
    timezone,
  }).slice(0, 6);

  const [year, month] = monthKey.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leading = (firstWeekday + 6) % 7;
  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Calendar"
        title="Dates we refuse to forget"
        description="Anniversaries, birthdays, trips planned and trips remembered — all counted down in your couple timezone."
        actions={<EventForm />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="surface-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <Link
              href={`/calendar?month=${shiftDayKey(`${monthKey}-01`, -1).slice(0, 7)}`}
              className="rounded-full border border-[var(--line)] p-1.5 text-muted hover:text-ink"
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </Link>
            <h2 className="display text-base font-semibold text-ink">{monthLabel}</h2>
            <Link
              href={`/calendar?month=${shiftDayKey(`${monthKey}-28`, 4).slice(0, 7)}`}
              className="rounded-full border border-[var(--line)] p-1.5 text-muted hover:text-ink"
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wide text-muted">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: leading }, (_, index) => (
              <span key={`pad-${index}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1;
              const key = `${monthKey}-${String(day).padStart(2, "0")}`;
              const dayEvents = eventMap[key] ?? [];
              const isToday = key === today;
              return (
                <div
                  key={key}
                  className={`min-h-[52px] rounded-xl border p-1 text-left transition-colors ${
                    isToday
                      ? "border-deeprose bg-rose-50/70 dark:bg-rose-300/10"
                      : dayEvents.length
                        ? "border-rose-200/70 bg-rose-50/30 dark:border-rose-300/20 dark:bg-rose-300/5"
                        : "border-transparent hover:bg-[var(--elevated)]"
                  }`}
                >
                  <span className={`text-[11px] ${isToday ? "font-semibold text-deeprose dark:text-rose-200" : "text-muted"}`}>
                    {day}
                  </span>
                  <div className="mt-0.5 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => (
                      <p key={event._id} className="truncate text-[9.5px] leading-tight text-ink/80" title={event.title}>
                        {TYPE_EMOJI[event.type] ?? "✨"} {event.title}
                      </p>
                    ))}
                    {dayEvents.length > 2 && <p className="text-[9px] text-muted">+{dayEvents.length - 2}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface-card p-5">
            <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
              <Clock className="size-4 text-rose-500" /> Counting down
            </h2>
            <ul className="mt-3 space-y-2.5">
              {countdowns.map((countdown) => (
                <li key={countdown.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {TYPE_EMOJI[countdown.type] ?? "✨"} {countdown.title}
                    </p>
                    <p className="text-[10.5px] text-muted">
                      {countdown.date.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}
                      {countdown.yearsCount ? ` · ${countdown.yearsCount} years` : ""}
                    </p>
                  </div>
                  <Badge variant={countdown.daysRemaining <= 7 ? "default" : "outline"} className="shrink-0">
                    {countdown.daysRemaining === 0 ? "today" : `${countdown.daysRemaining}d`}
                  </Badge>
                </li>
              ))}
              {countdowns.length === 0 && <li className="text-[12.5px] text-muted">Add a date to start counting.</li>}
            </ul>
          </div>

          {milestones.length > 0 && (
            <div className="surface-card p-5">
              <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
                <Sparkles className="size-4 text-lavender-500" /> Milestones ahead
              </h2>
              <ul className="mt-3 space-y-2">
                {milestones.map((milestone) => (
                  <li key={milestone.days} className="flex items-center justify-between text-[12.5px]">
                    <span className="text-ink">{milestone.days} days together</span>
                    <span className="text-muted">
                      {milestone.daysRemaining === 0 ? "today" : `in ${milestone.daysRemaining} days`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="display text-base font-semibold text-ink">All our dates</h2>
        {events.length === 0 ? (
          <EmptyState
            icon={CalendarHeart}
            title="No dates saved yet"
            description="Start with the obvious ones — the day you met, your anniversary, both birthdays."
            action={<EventForm />}
          />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {events
              .slice()
              .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
              .map((event) => (
                <div key={event._id} className="surface-card flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="display text-[14px] font-semibold text-ink">
                      {TYPE_EMOJI[event.type] ?? "✨"} {event.title}
                    </p>
                    <p className="text-[11px] text-muted">
                      {new Date(event.date).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                      {event.recurring === "yearly" ? " · every year" : " · once"}
                    </p>
                    {event.description && <p className="mt-1 text-[12px] text-muted">{event.description}</p>}
                  </div>
                  <EventDelete eventId={event._id} />
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
