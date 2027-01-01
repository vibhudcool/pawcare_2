"use client";

import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveMood } from "@/app/actions/engagement";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MOOD_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Mood, Visibility } from "@/types";

export function MoodPicker({
  initialMood,
  initialNote,
  initialVisibility,
}: {
  initialMood: Mood | null;
  initialNote: string;
  initialVisibility: Visibility;
}) {
  const router = useRouter();
  const [mood, setMood] = useState<Mood | null>(initialMood);
  const [note, setNote] = useState(initialNote);
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {MOOD_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setMood(option.value)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-2xl border p-3 transition-all",
              mood === option.value
                ? "border-rose-300 bg-rose-50/80 shadow-soft dark:border-rose-300/30 dark:bg-rose-300/10"
                : "border-[var(--line)] bg-[var(--surface)] hover:-translate-y-0.5 hover:border-rose-200",
            )}
            aria-pressed={mood === option.value}
            title={option.label}
          >
            <span className="text-2xl" aria-hidden="true">
              {option.emoji}
            </span>
            <span className="text-[11.5px] font-medium text-ink">{option.label}</span>
          </button>
        ))}
      </div>

      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={3}
        maxLength={400}
        placeholder="A line about why — optional, and only shared if you choose."
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-[var(--line)] p-0.5">
          {(["private", "shared"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setVisibility(value)}
              className={cn(
                "rounded-full px-3 py-1 text-[11.5px] font-medium capitalize transition-colors",
                visibility === value ? "bg-deeprose text-white" : "text-muted hover:text-ink",
              )}
            >
              {value}
            </button>
          ))}
        </div>
        <Button
          className="ml-auto"
          disabled={pending || !mood}
          onClick={() =>
            startTransition(async () => {
              if (!mood) return;
              const result = await saveMood({ mood, note: note.trim() || undefined, visibility });
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success(result.message ?? "Saved");
              router.refresh();
            })
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save today&apos;s mood
        </Button>
      </div>
    </div>
  );
}
