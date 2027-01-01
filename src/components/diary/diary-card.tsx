import { Lock, MessageCircle, Users } from "lucide-react";
import Link from "next/link";

import { FavoriteButton } from "@/components/diary/favorite-button";
import { MoodPill } from "@/components/shared/misc";
import { Badge } from "@/components/ui/badge";
import { formatDate, timeAgo } from "@/lib/dates";
import { truncate } from "@/lib/utils";
import type { DiaryComment, DiaryEntry, DiaryReaction } from "@/types";

export type DiaryCardEntry = DiaryEntry & { reactions: DiaryReaction[]; commentCount: number };

export function DiaryCard({
  entry,
  authorName,
  showAuthor = false,
  href,
}: {
  entry: DiaryCardEntry;
  authorName: string;
  showAuthor?: boolean;
  href?: string;
}) {
  const reactionCount = entry.reactions.length;
  return (
    <article className="surface-card group relative flex flex-col gap-3 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-lift sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {entry.status === "draft" && <Badge variant="outline">Draft</Badge>}
            <Badge variant={entry.visibility === "shared" ? "default" : "neutral"} className="gap-1">
              {entry.visibility === "shared" ? <Users className="size-3" /> : <Lock className="size-3" />}
              {entry.visibility === "shared" ? "Shared" : "Private"}
            </Badge>
            {showAuthor && <Badge variant="lavender">{authorName}</Badge>}
            {entry.mood && <MoodPill mood={entry.mood} />}
          </div>
          <h3 className="display mt-2 text-[17px] font-semibold leading-snug text-ink">
            <Link href={href ?? `/diary/${entry._id}`} className="transition-colors hover:text-deeprose">
              {entry.title || "Untitled page"}
            </Link>
          </h3>
          <p className="mt-0.5 text-[11.5px] text-muted">
            {formatDate(entry.publishedAt ?? entry.updatedAt)} · {entry.wordCount} words ·{" "}
            {entry.publishedAt ? timeAgo(entry.publishedAt) : `edited ${timeAgo(entry.updatedAt)}`}
          </p>
        </div>
        <FavoriteButton entryId={entry._id} isFavorite={entry.isFavorite} />
      </div>

      <p className="diary-prose text-[13.5px] leading-relaxed text-muted">{truncate(entry.plainText, 210)}</p>

      {entry.attachments.some((item) => item.kind === "image") && (
        <div className="flex gap-2 overflow-hidden">
          {entry.attachments
            .filter((item) => item.kind === "image")
            .slice(0, 3)
            .map((image, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${image.url}-${index}`}
                src={image.url}
                alt={image.title ?? "Diary photo"}
                className="size-16 rounded-xl border border-[var(--line)] object-cover"
              />
            ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-dashed border-[var(--line)] pt-3 text-[11.5px] text-muted">
        <div className="flex flex-wrap items-center gap-1">
          {entry.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="rounded-full bg-[var(--elevated)] px-2 py-0.5 text-[10.5px]">
              #{tag}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {reactionCount > 0 && (
            <span className="inline-flex items-center gap-1">
              {entry.reactions.slice(0, 3).map((reaction) => reaction.emoji).join("")} {reactionCount}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="size-3.5" /> {entry.commentCount}
          </span>
          <Link href={`/diary/${entry._id}`} className="font-medium text-deeprose hover:underline dark:text-rose-200">
            Read
          </Link>
        </div>
      </div>
    </article>
  );
}
