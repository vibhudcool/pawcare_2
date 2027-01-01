import { Flame } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { moodMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Mood } from "@/types";

export function MoodPill({ mood, className }: { mood?: Mood | null; className?: string }) {
  const meta = moodMeta(mood);
  if (!meta) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium",
        meta.tone,
        className,
      )}
    >
      <span aria-hidden="true">{meta.emoji}</span>
      {meta.label}
    </span>
  );
}

export function StreakPill({ days, label, className }: { days: number; label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-amber-100/80 px-2.5 py-1 text-[11.5px] font-semibold text-amber-900 dark:bg-amber-300/10 dark:text-amber-200",
        className,
      )}
    >
      <Flame className="size-3.5" />
      {days} {label ?? "day streak"}
    </span>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  icon,
}: {
  title: string;
  description?: string;
  action?: { href: string; label: string };
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <section className={cn("surface-card flex flex-col p-5", className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="display flex items-center gap-2 text-[15.5px] font-semibold text-ink">
            {icon}
            {title}
          </h2>
          {description && <p className="mt-0.5 text-[12px] text-muted">{description}</p>}
        </div>
        {action && (
          <Link
            href={action.href}
            className="shrink-0 text-[11.5px] font-medium text-deeprose hover:underline dark:text-rose-200"
          >
            {action.label}
          </Link>
        )}
      </header>
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-[var(--line)] pb-2 last:border-0 last:pb-0">
      <span className="text-[12px] text-muted">{label}</span>
      <span className="text-right text-[13px] font-medium text-ink">{value}</span>
    </div>
  );
}
