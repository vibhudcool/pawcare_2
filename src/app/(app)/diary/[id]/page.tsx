import { ArrowLeft, CalendarDays, Lock, Pencil, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EntryThread } from "@/components/diary/entry-thread";
import { FavoriteButton } from "@/components/diary/favorite-button";
import { MoodPill } from "@/components/shared/misc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { getEntryForViewer, getEntryThread } from "@/services/diary.service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: "A diary page", description: `Entry ${id.slice(0, 6)} — private to your couple room.` };
}

export default async function DiaryEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, room, profile, partner } = await requireCouple();
  const entry = await getEntryForViewer(id, room, user.id);
  if (!entry) notFound();

  const thread = await getEntryThread(entry);
  const isAuthor = entry.authorId === user.id;
  const canInteract = !isAuthor && entry.visibility === "shared" && entry.status === "published";

  const members: Record<string, { name: string; image: string | null }> = {
    [user.id]: { name: profile.fullName || user.name, image: profile.avatarUrl ?? user.image ?? null },
    [partner.user.id]: {
      name: partner.profile?.fullName ?? partner.user.name,
      image: partner.profile?.avatarUrl ?? partner.user.image ?? null,
    },
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href={isAuthor ? "/diary" : "/partner-diary"}>
            <ArrowLeft className="size-4" /> Back
          </Link>
        </Button>
        <div className="flex items-center gap-1">
          <FavoriteButton entryId={entry._id} isFavorite={entry.isFavorite} />
          {isAuthor && (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/diary/${entry._id}/edit`}>
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
          )}
        </div>
      </div>

      <article className="surface-card overflow-hidden">
        <div className="border-b border-[var(--line)] bg-gradient-to-r from-rose-50/70 to-lavender-50/50 px-5 py-6 sm:px-8 dark:from-rose-300/5 dark:to-lavender-300/5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={entry.visibility === "shared" ? "default" : "neutral"} className="gap-1">
              {entry.visibility === "shared" ? <Users className="size-3" /> : <Lock className="size-3" />}
              {entry.visibility === "shared" ? "Shared" : "Private"}
            </Badge>
            {entry.status === "draft" && <Badge variant="outline">Draft</Badge>}
            {entry.mood && <MoodPill mood={entry.mood} />}
          </div>
          <h1 className="display mt-3 text-2xl font-semibold leading-tight text-ink sm:text-3xl">
            {entry.title || "Untitled page"}
          </h1>
          <p className="mt-2 inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" />
              {formatDateTime(entry.publishedAt ?? entry.updatedAt, room.timezone || profile.timezone)}
            </span>
            <span>{entry.wordCount} words</span>
            <span>By {isAuthor ? "you" : partner.user.name}</span>
          </p>
        </div>

        <div className="px-5 py-6 sm:px-8">
          {/* Content was sanitized server-side on write; safe to render. */}
          <div className="diary-prose" dangerouslySetInnerHTML={{ __html: entry.content }} />

          {entry.attachments.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {entry.attachments.map((attachment, index) =>
                attachment.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${attachment.url}-${index}`}
                    src={attachment.url}
                    alt={attachment.title ?? "Diary attachment"}
                    className="w-full rounded-2xl border border-[var(--line)] object-cover"
                  />
                ) : attachment.kind === "video" ? (
                  <video
                    key={`${attachment.url}-${index}`}
                    src={attachment.url}
                    controls
                    className="w-full rounded-2xl border border-[var(--line)]"
                  />
                ) : (
                  <audio key={`${attachment.url}-${index}`} src={attachment.url} controls className="w-full" />
                ),
              )}
            </div>
          )}

          {entry.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5">
              {entry.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-[var(--elevated)] px-2.5 py-1 text-[11px] text-muted">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>

      <div className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">
          {isAuthor ? "Their reactions" : `Leave something for ${partner.user.name}`}
        </h2>
        <p className="mb-4 mt-0.5 text-[12px] text-muted">
          {entry.visibility === "shared"
            ? "Only the two of you can see this thread."
            : "This page is private — reactions and comments stay disabled."}
        </p>
        <EntryThread
          entryId={entry._id}
          reactions={thread.reactions.map((reaction) => ({ userId: reaction.userId, emoji: reaction.emoji }))}
          comments={thread.comments.map((comment) => ({
            id: comment._id,
            userId: comment.userId,
            body: comment.body,
            createdAt: comment.createdAt.toISOString(),
          }))}
          viewerId={user.id}
          canInteract={canInteract}
          members={members}
        />
      </div>
    </div>
  );
}
