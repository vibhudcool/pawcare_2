import { WifiOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "You're offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[var(--canvas)] px-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-rose-100/70 text-deeprose dark:bg-rose-300/10">
        <WifiOff className="size-7" />
      </span>
      <h1 className="display text-2xl font-semibold text-ink">You&apos;re offline</h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted">
        Your memories are private, so we never store them on your device for offline reading. Reconnect and your room will
        be right where you left it.
      </p>
      <Button asChild>
        <Link href="/dashboard">Try again</Link>
      </Button>
    </main>
  );
}
