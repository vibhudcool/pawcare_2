import Link from "next/link";

import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", showWordmark = true }: { className?: string; href?: string | null; showWordmark?: boolean }) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative flex size-9 items-center justify-center rounded-2xl bg-rose-lavender text-white shadow-soft">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true">
          <path
            d="M12 20.5s-7.5-4.4-7.5-9.6A4.4 4.4 0 0 1 12 8.2a4.4 4.4 0 0 1 7.5 2.7c0 5.2-7.5 9.6-7.5 9.6Z"
            fill="currentColor"
            opacity="0.95"
          />
          <path d="M9.2 12.1c.9 1.4 2 2 2.8 2s1.9-.6 2.8-2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="display text-[17px] font-semibold tracking-tight text-ink">Between Us</span>
          <span className="text-[10px] uppercase tracking-[0.22em] text-muted">two hearts · one story</span>
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="rounded-xl focus-visible:outline-none">
      {content}
    </Link>
  );
}
