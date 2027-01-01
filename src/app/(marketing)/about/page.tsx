import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "Why Between Us exists: a private, non-social home for a couple's memories.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <Reveal>
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-500">About</p>
        <h1 className="display mt-3 text-4xl font-semibold text-ink">A home for the two of you, not an audience</h1>
        <div className="diary-prose mt-6 text-[15px] text-muted">
          <p>
            Most apps ask you to perform your relationship. Between Us does the opposite: it gives you a small, quiet room
            with a door that only two keys open.
          </p>
          <p>
            We built it around the things couples actually say they wish they had kept — the ordinary Tuesday, the first
            apartment, the letter you meant to write on their birthday. A diary that remembers what you forget. A timeline
            that never gets scrolled past. Streaks that reward showing up rather than performing.
          </p>
          <p>
            There is no feed, no follower count and no discovery page. There is no way for another couple to reach your
            pages, and no way for an administrator to read them. The admin portal exists for operational metadata only:
            account states, aggregate counts, support tickets and the question library.
          </p>
          <p>
            <strong className="text-ink">What we promise:</strong> your writing belongs to you. Export it any time, close
            your room whenever you want, and take your own pages with you. When a relationship ends, access is revoked
            instantly and nothing is ever carried into a new one.
          </p>
          <p>
            <strong className="text-ink">What we won&apos;t pretend:</strong> diaries and letters are protected by strict
            server-side authorisation and encryption at rest, but they are not yet end-to-end encrypted. That means a
            server operator with infrastructure access could technically read stored content. We are explicit about this
            because trust is the entire product.
          </p>
        </div>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/register">Create your room</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/privacy">Read the privacy policy</Link>
          </Button>
        </div>
      </Reveal>
    </div>
  );
}
