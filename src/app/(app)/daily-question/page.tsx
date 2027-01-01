import { Eye, HelpCircle, MessageCircleHeart, Sparkles } from "lucide-react";
import type { Metadata } from "next";

import { QuestionForm } from "@/components/engagement/question-form";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDayKey } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { answerHistory, questionStats, todayQuestionState } from "@/services/questions.service";

export const metadata: Metadata = { title: "Daily question" };
export const dynamic = "force-dynamic";

export default async function DailyQuestionPage() {
  const { user, room, profile, partner } = await requireCouple();
  const timezone = room.timezone || profile.timezone;
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  const [state, history, stats] = await Promise.all([
    todayQuestionState(room, user.id, timezone),
    answerHistory(room, user.id, 20),
    questionStats(room, user.id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Daily question"
        title="One question a day"
        description="Written by our curators, answered by both of you. Neither answer is visible until you have both submitted — not through the UI, and not through the network."
        actions={<Badge variant="lavender" className="gap-1"><HelpCircle className="size-3" /> {state?.question.category ?? "daily"}</Badge>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Together" value={stats.together} icon={MessageCircleHeart} hint="Days you both answered" />
        <StatCard label="Your answers" value={stats.mine} icon={Sparkles} accent="rose" hint="Total submitted" />
        <StatCard label={`${partnerName}'s`} value={stats.partner} icon={Sparkles} accent="lavender" hint="Total submitted" />
        <StatCard
          label="Today"
          value={state?.revealed ? "Revealed" : state?.myAnswer ? "Waiting" : "Open"}
          icon={Eye}
          accent="emerald"
          hint={state ? formatDayKey(state.dayKey) : "No question"}
        />
      </div>

      {state ? (
        <div className="surface-card overflow-hidden">
          <div className="border-b border-[var(--line)] bg-gradient-to-r from-lavender-50/80 to-rose-50/60 px-5 py-6 dark:from-lavender-300/5 dark:to-rose-300/5">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-lavender-600 dark:text-lavender-200">Today&apos;s question</p>
            <h2 className="display mt-2 text-xl font-semibold leading-snug text-ink">{state.question.question}</h2>
          </div>
          <div className="space-y-5 p-5">
            {state.revealed ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { name: "You", answer: state.myAnswer, accent: "rose" as const },
                  { name: partnerName, answer: state.partnerAnswer, accent: "lavender" as const },
                ].map((side) => (
                  <div
                    key={side.name}
                    className={
                      side.accent === "rose"
                        ? "rounded-2xl border border-rose-200/70 bg-rose-50/50 p-4 dark:border-rose-300/20 dark:bg-rose-300/5"
                        : "rounded-2xl border border-lavender-200/70 bg-lavender-50/50 p-4 dark:border-lavender-300/20 dark:bg-lavender-300/5"
                    }
                  >
                    <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{side.name}</p>
                    <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">{side.answer?.answer}</p>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <QuestionForm questionId={state.question._id} initialAnswer={state.myAnswer?.answer ?? ""} />
                <div className="flex items-start gap-2 rounded-2xl bg-[var(--elevated)]/70 p-3">
                  <Eye className="mt-0.5 size-3.5 text-muted" />
                  <p className="text-[11.5px] leading-relaxed text-muted">
                    {state.myAnswer
                      ? `Your answer is locked in. ${partnerName} hasn't answered yet — theirs will appear here the moment they do.`
                      : "Answer first. You will see both answers together, only after your partner submits theirs too."}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="surface-card p-8 text-center">
          <p className="display text-lg font-semibold text-ink">No question for today</p>
          <p className="mt-1 text-[12.5px] text-muted">
            Questions are managed by the Between Us team. A new one appears every day.
          </p>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="display text-base font-semibold text-ink">Your history</h2>
        {history.length === 0 ? (
          <p className="text-[12.5px] text-muted">Answers will collect here, day by day.</p>
        ) : (
          <div className="space-y-2">
            {history.map((row) => (
              <details key={row.dayKey} className="surface-card p-4 [&_summary]:cursor-pointer">
                <summary className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium text-ink">
                  <span className="min-w-0 truncate">{row.question?.question ?? "Earlier question"}</span>
                  <span className="text-[11px] font-normal text-muted">{formatDate(row.dayKey)}</span>
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted">You</p>
                    <p className="mt-1 whitespace-pre-wrap text-[12.5px] text-ink/90">{row.myAnswer?.answer ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{partnerName}</p>
                    <p className="mt-1 whitespace-pre-wrap text-[12.5px] text-ink/90">
                      {row.partnerAnswer?.answer ?? "Not answered"}
                    </p>
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
