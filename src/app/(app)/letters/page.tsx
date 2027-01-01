import { Clock, Heart, Lock, MailOpen, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { LetterComposer } from "@/components/letters/letter-composer";
import { OpenLetterButton } from "@/components/letters/open-letter-button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { displayName, truncate } from "@/lib/utils";
import { letterStats, listFutureLetters } from "@/services/letters.service";

export const metadata: Metadata = { title: "Love letters" };
export const dynamic = "force-dynamic";

export default async function LettersPage() {
  const { user, room, partner } = await requireCouple();
  const [letters, stats] = await Promise.all([listFutureLetters(room, user.id), letterStats(room, user.id)]);
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  const incoming = letters.filter((letter) => letter.fromUserId !== user.id);
  const outgoing = letters.filter((letter) => letter.fromUserId === user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Love letters"
        title="Words that wait"
        description="Future letters are sealed by the server clock. Until the unlock moment, the text never leaves the database — not even in the page source."
        actions={<LetterComposer mode="future" partnerName={partnerName} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Written by you" value={stats.written} icon={Heart} hint="Letters you have sealed" />
        <StatCard label="Sealed for you" value={stats.sealedForYou} icon={Lock} accent="lavender" hint="Still waiting" />
        <StatCard label="Ready to open" value={stats.readyToOpen} icon={MailOpen} accent="amber" hint="The moment has arrived" />
        <StatCard label="Open-when shelf" value={stats.openWhen} icon={Sparkles} accent="emerald" hint="Always available to you" />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="display text-base font-semibold text-ink">Waiting for you</h2>
          <Badge variant="outline">{incoming.length}</Badge>
        </div>
        {incoming.length === 0 ? (
          <EmptyState
            icon={Lock}
            title="No letters waiting"
            description={`When ${partnerName} writes something for later, it will wait here — sealed until its day.`}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {incoming.map((letter) => (
              <article
                key={letter.id}
                className="envelope-card group relative overflow-hidden rounded-3xl border border-[var(--line)] bg-gradient-to-br from-rose-50 to-lavender-50/60 p-5 dark:from-rose-300/5 dark:to-lavender-300/5"
              >
                <div className="flex items-start justify-between">
                  <span className="rounded-full bg-white/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-deeprose dark:bg-white/10 dark:text-rose-200">
                    {letter.locked ? "Sealed" : letter.opened ? "Read" : "Ready"}
                  </span>
                  <span className="text-2xl" aria-hidden="true">
                    {letter.locked ? "💌" : "💞"}
                  </span>
                </div>
                <h3 className="display mt-3 text-[16px] font-semibold leading-snug text-ink">{letter.title}</h3>
                <p className="mt-1 text-[11.5px] text-muted">
                  {letter.locked
                    ? `Unlocks ${formatDate(letter.unlockAt)} · in ${letter.daysRemaining} days`
                    : letter.opened
                      ? "Opened — kept forever in your archive"
                      : "Unlocked — open when you are ready"}
                </p>
                {letter.locked && letter.content && <p className="mt-2 text-[13px] text-muted">{truncate(letter.content, 90)}</p>}
                <div className="mt-4">
                  {letter.locked ? (
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                      <Clock className="size-3.5" /> {letter.daysRemaining} days to go
                    </span>
                  ) : letter.opened ? (
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/letters/${letter.id}`}>Read again</Link>
                    </Button>
                  ) : (
                    <OpenLetterButton letterId={letter.id} />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="display text-base font-semibold text-ink">Written by you</h2>
          <Badge variant="outline">{outgoing.length}</Badge>
        </div>
        {outgoing.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="You haven't sealed a letter yet"
            description="Pick a moment in the future — an anniversary, a hard week, a birthday — and write into it."
            action={<LetterComposer mode="future" partnerName={partnerName} />}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {outgoing.map((letter) => (
              <Link
                key={letter.id}
                href={`/letters/${letter.id}`}
                className="surface-card flex items-start gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-lift"
              >
                <span className="text-xl" aria-hidden="true">
                  {letter.locked ? "🔒" : "📖"}
                </span>
                <div className="min-w-0">
                  <p className="display truncate text-[14px] font-semibold text-ink">{letter.title}</p>
                  <p className="text-[11px] text-muted">
                    {letter.locked ? `Unlocks ${formatDate(letter.unlockAt)}` : `Unlocked ${formatDate(letter.unlockAt)}`}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
