"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Cloud, Heart, Lock, Loader2, Send, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { removeDiaryEntry, saveDiaryEntry, autosaveDraft } from "@/app/actions/diary";
import { RichTextEditor } from "@/components/diary/rich-text-editor";
import { MediaUploader } from "@/components/media/media-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MOOD_OPTIONS } from "@/lib/constants";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import type { Attachment, Mood, Visibility } from "@/types";

export type ComposerEntry = {
  id?: string;
  title: string;
  content: string;
  mood: Mood | null;
  tags: string[];
  visibility: Visibility;
  status: "draft" | "published";
  attachments: Attachment[];
};

const AUTOSAVE_MS = 20_000;

export function DiaryComposer({
  entry,
  partnerName,
  timezone,
}: {
  entry?: ComposerEntry;
  partnerName: string;
  timezone: string;
}) {
  const router = useRouter();
  const mounted = useMounted();
  const [pending, startTransition] = useTransition();
  const [entryId, setEntryId] = useState<string | undefined>(entry?.id);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [content, setContent] = useState(entry?.content ?? "");
  const [mood, setMood] = useState<Mood | null>(entry?.mood ?? null);
  const [tags, setTags] = useState((entry?.tags ?? []).join(", "));
  const [visibility, setVisibility] = useState<Visibility>(entry?.visibility ?? "shared");
  const [attachments, setAttachments] = useState<Attachment[]>(entry?.attachments ?? []);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [dirty, setDirty] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const stateRef = useRef({ title, content, mood, visibility, tags, attachments });

  stateRef.current = { title, content, mood, visibility, tags, attachments };

  const wordCount = useMemo(
    () => content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length,
    [content],
  );
  const plainLength = useMemo(() => content.replace(/<[^>]+>/g, "").trim().length, [content]);

  useEffect(() => {
    if (!dirty) return;
    const timer = window.setInterval(async () => {
      const snapshot = stateRef.current;
      if (!snapshot.title && !snapshot.content) return;
      const result = await autosaveDraft({
        entryId,
        title: snapshot.title,
        content: snapshot.content,
        mood: snapshot.mood,
        visibility: snapshot.visibility,
        tags: snapshot.tags,
        attachments: snapshot.attachments,
      });
      if (result.ok && result.data) {
        setEntryId(result.data.id);
        setSavedAt(new Date(result.data.savedAt));
        setDirty(false);
      }
    }, AUTOSAVE_MS);
    return () => window.clearInterval(timer);
  }, [dirty, entryId]);

  const markDirty = () => {
    if (!dirty) setDirty(true);
  };

  const submit = (status: "draft" | "published") => {
    if (status === "published" && plainLength < 1) {
      toast.error("Write something you want to remember first.");
      return;
    }
    startTransition(async () => {
      const result = await saveDiaryEntry({
        entryId,
        title: title.trim() || (status === "draft" ? "Untitled draft" : ""),
        content: content || "<p></p>",
        mood,
        tags,
        visibility,
        status,
        attachments,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setDirty(false);
      toast.success(result.message ?? "Saved");
      if (status === "published" && result.data) {
        router.push(`/diary/${result.data.id}`);
      } else if (result.data) {
        setEntryId(result.data.id);
        router.replace(`/diary/${result.data.id}/edit`);
      }
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Cloud className="size-3.5" />
          {mounted && savedAt
            ? `Autosaved at ${savedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
            : "Autosaves as you write"}
        </span>
        <span>
          {wordCount} words · {timezone}
        </span>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="entry-title">Title</Label>
        <Input
          id="entry-title"
          value={title}
          maxLength={140}
          placeholder="Give today a name"
          onChange={(event) => {
            setTitle(event.target.value);
            markDirty();
          }}
          className="display h-12 border-0 border-b border-[var(--line)] bg-transparent px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
        />
      </div>

      <RichTextEditor
        value={content}
        onChange={(html) => {
          setContent(html);
          markDirty();
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Mood</Label>
          <div className="flex flex-wrap gap-1.5">
            {MOOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setMood(mood === option.value ? null : option.value);
                  markDirty();
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11.5px] font-medium transition-all",
                  mood === option.value
                    ? "border-transparent bg-rose-lavender text-white shadow-soft"
                    : "border-[var(--line)] bg-[var(--elevated)] text-muted hover:border-rose-300 hover:text-deeprose",
                )}
                aria-pressed={mood === option.value}
              >
                <span aria-hidden="true">{option.emoji}</span>
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tags">Tags</Label>
          <Input
            id="tags"
            value={tags}
            placeholder="rainy day, first apartment, chai"
            onChange={(event) => {
              setTags(event.target.value);
              markDirty();
            }}
          />
          <p className="text-[11px] text-muted">Comma separated, up to 8 tags.</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Who can read this?</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              {
                value: "private" as const,
                icon: Lock,
                title: "Private",
                body: "Only you. Not even your partner.",
              },
              {
                value: "shared" as const,
                icon: Users,
                title: "Shared",
                body: `${partnerName} can read, react and comment.`,
              },
            ]
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setVisibility(option.value);
                markDirty();
              }}
              className={cn(
                "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all",
                visibility === option.value
                  ? "border-rose-300 bg-rose-50/70 shadow-soft dark:border-rose-300/30 dark:bg-rose-300/5"
                  : "border-[var(--line)] bg-[var(--surface)] hover:border-rose-200",
              )}
              aria-pressed={visibility === option.value}
            >
              <option.icon
                className={cn("mt-0.5 size-4", visibility === option.value ? "text-deeprose dark:text-rose-200" : "text-muted")}
              />
              <span>
                <span className="block text-[13px] font-medium text-ink">{option.title}</span>
                <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{option.body}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Photos, videos and voice notes</Label>
        <MediaUploader value={attachments} onChange={(next) => { setAttachments(next); markDirty(); }} max={12} />
      </div>

      <div className="flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center">
        <Button onClick={() => submit("published")} disabled={pending} className="sm:order-2 sm:ml-auto">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          Publish
        </Button>
        <Button variant="secondary" onClick={() => submit("draft")} disabled={pending} className="sm:order-1">
          Save as draft
        </Button>
        {entryId && (
          <Button variant="ghost" onClick={() => setShowDelete(true)} className="text-red-600 dark:text-red-300">
            <Trash2 className="size-4" /> Delete
          </Button>
        )}
        <p className="text-[11px] leading-relaxed text-muted sm:order-3 sm:max-w-[16rem] sm:text-right">
          Drafts never count toward your streak — only published pages do.
        </p>
      </div>

      <AnimatePresence>
        {showDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/50 p-4 backdrop-blur-sm"
          >
            <div className="surface-card w-full max-w-sm p-6">
              <h3 className="display text-lg font-semibold text-ink">Delete this page?</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                This cannot be undone. Comments and reactions on it will be removed too.
              </p>
              <div className="mt-5 flex gap-2">
                <Button variant="secondary" className="flex-1" onClick={() => setShowDelete(false)}>
                  Keep it
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      if (!entryId) return;
                      const result = await removeDiaryEntry(entryId);
                      if (!result.ok) {
                        toast.error(result.error);
                        return;
                      }
                      toast.success("Page deleted");
                      router.push("/diary");
                      router.refresh();
                    })
                  }
                >
                  Delete
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="flex items-center gap-1.5 text-[11px] text-muted">
        <Heart className="size-3 text-rose-400" /> You can edit your own pages any time.
        <Check className="size-3 text-emerald-500" /> Published pages appear in your partner&apos;s diary only if shared.
      </p>
    </div>
  );
}
