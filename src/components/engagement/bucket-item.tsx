"use client";

import { CalendarDays, Check, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { removeBucketItem, setBucketComplete } from "@/app/actions/engagement";
import { BUCKET_CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function BucketItem({
  item,
  ownerName,
}: {
  item: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    priority: string;
    targetDate: string | null;
    completed: boolean;
    completedByName: string | null;
  };
  ownerName: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const meta = BUCKET_CATEGORY_LABELS[item.category] ?? { label: item.category, emoji: "✨" };

  return (
    <div
      className={cn(
        "surface-card flex items-start gap-3 p-4 transition-all",
        item.completed && "bg-[var(--elevated)]/50",
      )}
    >
      <button
        type="button"
        disabled={pending}
        aria-pressed={item.completed}
        aria-label={item.completed ? "Mark as not done" : "Mark as done"}
        onClick={() =>
          startTransition(async () => {
            const result = await setBucketComplete({ itemId: item.id, completed: !item.completed });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            router.refresh();
          })
        }
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-all",
          item.completed
            ? "border-transparent bg-emerald-500 text-white"
            : "border-[var(--line)] text-transparent hover:border-rose-300",
        )}
      >
        {pending ? <Loader2 className="size-3.5 animate-spin text-muted" /> : <Check className="size-3.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("display text-[14.5px] font-semibold leading-snug text-ink", item.completed && "line-through opacity-70")}>
          {item.title}
        </p>
        {item.description && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{item.description}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10.5px] text-muted">
          <span className="rounded-full bg-[var(--elevated)] px-2 py-0.5">
            {meta.emoji} {meta.label}
          </span>
          {item.targetDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" /> {formatDate(item.targetDate)}
            </span>
          )}
          <span>· added by {ownerName}</span>
          {item.completed && item.completedByName && <span className="text-emerald-600">· done by {item.completedByName}</span>}
        </div>
      </div>

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirming) {
            setConfirming(true);
            window.setTimeout(() => setConfirming(false), 3000);
            return;
          }
          startTransition(async () => {
            const result = await removeBucketItem(item.id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Removed");
            router.refresh();
          });
        }}
        className={cn(
          "rounded-lg p-1.5 text-muted transition-colors hover:bg-red-50 hover:text-red-600",
          confirming && "bg-red-50 text-red-600",
        )}
        aria-label="Remove item"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}
