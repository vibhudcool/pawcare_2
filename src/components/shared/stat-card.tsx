import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "rose",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: LucideIcon;
  accent?: "rose" | "lavender" | "amber" | "emerald";
  className?: string;
}) {
  const accents = {
    rose: "bg-rose-100/80 text-rose-700 dark:bg-rose-300/10 dark:text-rose-200",
    lavender: "bg-lavender-100/80 text-lavender-700 dark:bg-lavender-300/10 dark:text-lavender-200",
    amber: "bg-amber-100/80 text-amber-700 dark:bg-amber-300/10 dark:text-amber-200",
    emerald: "bg-emerald-100/80 text-emerald-700 dark:bg-emerald-300/10 dark:text-emerald-200",
  } as const;

  return (
    <div className={cn("surface-card flex items-start gap-3.5 p-4 sm:p-5", className)}>
      {Icon && (
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-2xl", accents[accent])}>
          <Icon className="size-[18px]" />
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
        <p className="display mt-1 text-2xl font-semibold leading-none text-ink">{value}</p>
        {hint && <p className="mt-1.5 text-xs leading-snug text-muted">{hint}</p>}
      </div>
    </div>
  );
}
