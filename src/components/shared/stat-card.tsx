import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  pink: "bg-primary/30 text-burgundy",
  sky: "bg-secondary/50 text-secondary-foreground",
  burgundy: "bg-burgundy text-burgundy-foreground",
  plain: "bg-muted text-foreground",
} as const;

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "pink",
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  hint?: string;
  tone?: keyof typeof tones;
}) {
  return (
    <div className="flex items-center gap-4 border-b border-border pb-4">
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-sm",
          tones[tone]
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <p className="font-display text-3xl leading-none text-burgundy">
          {value}
        </p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
