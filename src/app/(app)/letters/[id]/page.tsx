import { ArrowLeft, Clock, Lock, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OpenLetterButton } from "@/components/letters/open-letter-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { getLetterForViewer } from "@/services/letters.service";

export const metadata: Metadata = { title: "A letter" };
export const dynamic = "force-dynamic";

export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, room, profile, partner } = await requireCouple();
  const letter = await getLetterForViewer(id, room, user.id);
  if (!letter) notFound();

  const isRecipient = letter.toUserId === user.id;
  const fromName = letter.fromUserId === user.id ? profile.fullName || user.name : partner.profile?.fullName ?? partner.user.name;
  const timezone = room.timezone || profile.timezone;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Button asChild variant="ghost" size="sm">
        <Link href={letter.kind === "open-when" ? "/open-when" : "/letters"}>
          <ArrowLeft className="size-4" /> Back
        </Link>
      </Button>

      {letter.locked ? (
        <div className="surface-card overflow-hidden">
          <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-rose-100 via-lavender-100 to-rose-50 dark:from-rose-300/10 dark:via-lavender-300/10 dark:to-rose-300/5">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              <span className="text-5xl" aria-hidden="true">
                💌
              </span>
              <p className="display text-xl font-semibold text-ink">Sealed until {formatDate(letter.unlockAt)}</p>
              <p className="inline-flex items-center gap-1.5 text-[12px] text-muted">
                <Clock className="size-3.5" /> {letter.daysRemaining} days to go
              </p>
            </div>
          </div>
          <div className="space-y-2 p-6 text-center">
            <p className="display text-lg font-semibold text-ink">{letter.title}</p>
            <p className="text-[12.5px] leading-relaxed text-muted">
              The contents of this letter are not loaded into this page — the server only releases the words once the
              unlock moment has passed, and it checks its own clock, not yours.
            </p>
            <p className="text-[11.5px] text-muted">From {fromName}</p>
          </div>
        </div>
      ) : (
        <article className="surface-card overflow-hidden">
          <div className="border-b border-[var(--line)] bg-gradient-to-r from-rose-50/80 to-lavender-50/60 px-6 py-6 dark:from-rose-300/5 dark:to-lavender-300/5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="default" className="gap-1">
                <Users className="size-3" /> {isRecipient ? "For you" : "From you"}
              </Badge>
              <Badge variant="outline">
                <Lock className="size-3" /> {letter.opened ? "Opened" : "Unlocked"}
              </Badge>
            </div>
            <h1 className="display mt-3 text-2xl font-semibold text-ink">{letter.title}</h1>
            <p className="mt-1 text-[11.5px] text-muted">
              {isRecipient ? `From ${fromName}` : `To ${partner.profile?.fullName ?? partner.user.name}`} · unlock set for{" "}
              {formatDateTime(letter.unlockAt, timezone)}
            </p>
          </div>
          <div className="px-6 py-6">
            {letter.opened || letter.kind === "open-when" ? (
              <>
                <div className="diary-prose whitespace-pre-wrap">{letter.content}</div>
                {letter.attachments && letter.attachments.length > 0 && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {letter.attachments.map((attachment, index) =>
                      attachment.kind === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={`${attachment.url}-${index}`}
                          src={attachment.url}
                          alt="Letter attachment"
                          className="w-full rounded-2xl border border-[var(--line)]"
                        />
                      ) : (
                        <audio key={`${attachment.url}-${index}`} src={attachment.url} controls className="w-full" />
                      ),
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="text-4xl" aria-hidden="true">
                  💞
                </span>
                <p className="display text-lg font-semibold text-ink">It is time.</p>
                <p className="max-w-sm text-[12.5px] leading-relaxed text-muted">
                  {isRecipient
                    ? "This letter was written for exactly this moment. Take a breath before you open it."
                    : "The moment you chose has arrived. It's waiting for them."}
                </p>
                {isRecipient && <OpenLetterButton letterId={letter.id} label="Open now" />}
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
