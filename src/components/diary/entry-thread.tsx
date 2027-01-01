"use client";

import { Loader2, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { addDiaryComment, reactDiaryEntry, removeDiaryComment } from "@/app/actions/diary";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";

const EMOJIS = ["❤️", "🥰", "😂", "😮", "🥺", "🔥", "👏", "🌻"];

export function EntryThread({
  entryId,
  reactions,
  comments,
  viewerId,
  canInteract,
  members,
}: {
  entryId: string;
  reactions: { userId: string; emoji: string }[];
  comments: { id: string; userId: string; body: string; createdAt: string }[];
  viewerId: string;
  canInteract: boolean;
  members: Record<string, { name: string; image: string | null }>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const mine = reactions.find((reaction) => reaction.userId === viewerId)?.emoji ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        {EMOJIS.map((emoji) => {
          const count = reactions.filter((reaction) => reaction.emoji === emoji).length;
          return (
            <button
              key={emoji}
              type="button"
              disabled={!canInteract || pending}
              aria-pressed={mine === emoji}
              onClick={() =>
                startTransition(async () => {
                  const result = await reactDiaryEntry({ entryId, emoji });
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  router.refresh();
                })
              }
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[13px] transition-all",
                mine === emoji
                  ? "border-rose-300 bg-rose-50 dark:border-rose-300/30 dark:bg-rose-300/10"
                  : "border-[var(--line)] bg-[var(--surface)] hover:border-rose-200",
                !canInteract && "opacity-50",
              )}
              title={canInteract ? "React" : "Only published shared entries can be reacted to"}
            >
              <span aria-hidden="true">{emoji}</span>
              {count > 0 && <span className="text-[11px] text-muted">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {comments.length === 0 && <p className="text-[12.5px] text-muted">No comments yet. Say something kind.</p>}
        {comments.map((comment) => {
          const author = members[comment.userId] ?? { name: "Someone", image: null };
          return (
            <div key={comment.id} className="flex gap-2.5">
              <UserAvatar name={author.name} src={author.image} size="xs" />
              <div className="min-w-0 flex-1 rounded-2xl bg-[var(--elevated)] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-ink">{author.name}</p>
                  <span className="text-[10.5px] text-muted">{timeAgo(comment.createdAt)}</span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-ink/90">{comment.body}</p>
                {comment.userId === viewerId && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await removeDiaryComment(comment.id, entryId);
                        if (!result.ok) toast.error(result.error);
                        else router.refresh();
                      })
                    }
                    className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-muted hover:text-red-600"
                  >
                    <Trash2 className="size-3" /> Delete
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {canInteract && (
        <div className="space-y-2">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Leave a comment only they will see…"
          />
          <Button
            size="sm"
            disabled={pending || body.trim().length === 0}
            onClick={() =>
              startTransition(async () => {
                const result = await addDiaryComment({ entryId, body });
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                setBody("");
                toast.success("Comment added");
                router.refresh();
              })
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Comment
          </Button>
        </div>
      )}
    </div>
  );
}
