import { Heart, Lock, Sparkles } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { TAGLINE } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-rose-300 via-rose-300 to-lavender-300 p-10 text-white lg:flex">
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <div className="absolute -left-16 top-24 size-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-0 right-0 size-80 rounded-full bg-white/20 blur-3xl" />
        </div>
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-2.5 text-white">
            <span className="flex size-9 items-center justify-center rounded-2xl bg-white/25 backdrop-blur">
              <Heart className="size-4" />
            </span>
            <span className="display text-lg font-semibold">Between Us</span>
          </Link>
        </div>
        <div className="relative max-w-md space-y-5">
          <p className="hand text-2xl leading-snug">“Some stories are written in ink. Ours is written in moments.”</p>
          <p className="text-sm leading-relaxed text-white/85">
            Diaries, memories, letters and streaks for exactly two people. No feeds. No followers. No one else reading over
            your shoulder.
          </p>
          <ul className="space-y-2.5 text-[13px] text-white/85">
            <li className="flex items-center gap-2.5">
              <Lock className="size-4" /> Private room, opened by two keys only
            </li>
            <li className="flex items-center gap-2.5">
              <Sparkles className="size-4" /> 30-day milestones celebrated with confetti
            </li>
            <li className="flex items-center gap-2.5">
              <Heart className="size-4" /> Letters that unlock in the future
            </li>
          </ul>
        </div>
        <p className="relative text-xs uppercase tracking-[0.24em] text-white/70">{TAGLINE}</p>
      </aside>

      <div className="relative flex flex-col bg-[var(--canvas)]">
        <div className="flex items-center justify-between px-5 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="text-xs text-muted transition-colors hover:text-ink">
              Back home
            </Link>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
