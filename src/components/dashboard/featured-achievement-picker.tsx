"use client";

import { Loader2, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { setFeaturedAchievement } from "@/app/actions/profile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function FeaturedAchievementPicker({
  achievements,
  current,
}: {
  achievements: Array<{ code: string; name: string; rarity: string }>;
  current: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(current);
  const [pending, startTransition] = useTransition();

  const save = (code: string | null) => {
    startTransition(async () => {
      const result = await setFeaturedAchievement({ code });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSelected(code);
      toast.success(result.message ?? "Updated");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Star className="size-4" /> {current ? "Change featured badge" : "Feature a badge"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Feature an achievement</DialogTitle>
          <DialogDescription>
            Your featured badge appears next to your name on your profile and on the dashboard.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-72 space-y-1.5 overflow-y-auto">
          {achievements.length === 0 && (
            <p className="text-[13px] text-muted">You have not unlocked any achievements yet.</p>
          )}
          {achievements.map((achievement) => (
            <button
              key={achievement.code}
              type="button"
              disabled={pending}
              onClick={() => save(achievement.code)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-[13px] transition-colors",
                selected === achievement.code
                  ? "border-rose-300 bg-rose-50/70 text-ink dark:bg-rose-300/5"
                  : "border-[var(--line)] text-muted hover:border-rose-200",
              )}
            >
              <span>{achievement.name}</span>
              <span className="text-[10.5px] uppercase tracking-wide text-muted">{achievement.rarity}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => save(null)} disabled={pending || !selected}>
            Clear featured badge
          </Button>
          {pending && <Loader2 className="size-4 animate-spin text-muted" />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
