import {
  BookHeart,
  CalendarHeart,
  Camera,
  Flame,
  HeartHandshake,
  Lock,
  MailOpen,
  Mic,
  Smile,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/shared/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROMANTIC_LINES, TAGLINE } from "@/lib/constants";

const FEATURES = [
  {
    icon: BookHeart,
    title: "A daily diary for two",
    body: "Write the small things before they fade. Choose private or shared, with a rich editor, photos, voice notes and automatic drafts.",
  },
  {
    icon: Camera,
    title: "A memory timeline",
    body: "Polaroid-style cards, albums and full-screen galleries. Every first date, trip and ordinary Tuesday, kept somewhere safe.",
  },
  {
    icon: MailOpen,
    title: "Letters through time",
    body: "Seal a letter today and let it open on an anniversary. Write “open when you miss me” letters for the harder days.",
  },
  {
    icon: Flame,
    title: "Streaks that feel earned",
    body: "GitHub-style heatmaps, longest-streak records, and a shared couple streak that only grows when you both show up.",
  },
  {
    icon: HeartHandshake,
    title: "Daily questions",
    body: "One meaningful question a day. Both answers stay sealed until you have both written yours.",
  },
  {
    icon: Trophy,
    title: "Achievements worth keeping",
    body: "30-day milestones trigger a full-screen celebration — confetti, floating hearts and a badge you can pin to your profile.",
  },
  {
    icon: Smile,
    title: "Mood tracking, gently",
    body: "Name how you feel, share it if you want to. See the week's weather for both of you at a glance.",
  },
  {
    icon: Mic,
    title: "Voice memories",
    body: "Record a laugh, a good morning, a song sung badly. Private audio attached to the days it belongs to.",
  },
  {
    icon: CalendarHeart,
    title: "Everything on one calendar",
    body: "Birthdays, anniversaries, planned dates and trips — with countdowns that quietly remind you both.",
  },
];

const PRIVACY = [
  {
    icon: Lock,
    title: "Private by design",
    body: "Every query is scoped to your couple room on the server. Changing a URL or an API parameter returns nothing, because ownership is re-checked on every read.",
  },
  {
    icon: Users,
    title: "One room, two people",
    body: "Matching happens through verified email addresses and requires both of you to consent. Duplicate rooms are impossible — enforced by a unique index, not just a check.",
  },
  {
    icon: Sparkles,
    title: "Your story stays yours",
    body: "Admins can see account metadata and aggregate statistics only. Never a diary page, a letter, a mood note or a single photo.",
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden hero-glow">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-[8%] top-24 size-40 animate-float rounded-full bg-rose-300/25 blur-3xl" />
          <div className="absolute right-[12%] top-10 size-52 animate-float-delayed rounded-full bg-lavender-300/25 blur-3xl" />
        </div>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="space-y-7">
            <Reveal>
              <Badge variant="lavender" className="gap-1.5 px-3 py-1">
                <Lock className="size-3" /> A private digital home for couples
              </Badge>
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="display text-[42px] font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl">
                Two hearts.
                <br />
                One story.
                <span className="block bg-gradient-to-r from-rose-400 via-rose-500 to-lavender-400 bg-clip-text text-transparent">
                  Endless memories.
                </span>
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
                Between Us is a quiet room for exactly two people: daily diaries, a memory timeline, letters that unlock in
                the future, streaks worth celebrating, and the small rituals that keep you close — all invisible to
                everyone else.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="shadow-glow">
                  <Link href="/register">Create your private room</Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <Link href="/login">I already have one</Link>
                </Button>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="size-3.5 text-rose-400" /> Server-side authorisation on every read
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HeartHandshake className="size-3.5 text-rose-400" /> Both partners must consent
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-rose-400" /> Installs like an app
                </span>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1} y={26}>
            <div className="relative mx-auto w-full max-w-md">
              <div className="surface-card relative overflow-hidden p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center -space-x-3">
                    <span className="flex size-11 items-center justify-center rounded-full bg-rose-lavender text-sm font-semibold text-white ring-2 ring-white/80">
                      A
                    </span>
                    <span className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-lavender-300 to-rose-200 text-sm font-semibold text-white ring-2 ring-white/80">
                      R
                    </span>
                  </div>
                  <Badge variant="default" className="gap-1">
                    <Flame className="size-3" /> 47 day streak
                  </Badge>
                </div>
                <div className="mt-5 space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-muted">Today&apos;s page</p>
                  <h3 className="display text-xl font-semibold text-ink">The rain, and your terrible umbrella</h3>
                  <p className="diary-prose text-[13.5px] leading-relaxed text-muted">
                    You held the broken umbrella over me the whole way home and pretended it wasn&apos;t raining on you. I
                    noticed. I always notice.
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="size-3.5" /> Shared with R
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Smile className="size-3.5 text-rose-400" /> Loved
                  </span>
                </div>
              </div>

              <div className="surface-card absolute -bottom-10 -left-4 hidden w-56 rotate-[-3deg] p-4 sm:block">
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Unlocks in 12 days</p>
                <p className="hand mt-1 text-[15px] leading-snug text-ink">“For your birthday, my love”</p>
                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-rose-500">
                  <MailOpen className="size-3.5" /> A sealed letter
                </div>
              </div>

              <div className="surface-card absolute -right-3 -top-8 hidden rotate-[4deg] items-center gap-2 px-3 py-2 sm:flex">
                <span className="flex size-7 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <Trophy className="size-3.5" />
                </span>
                <span className="text-[11px] font-medium text-ink">Memory Keeper unlocked</span>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <div className="glass rounded-3xl px-5 py-4 text-center">
            <p className="text-sm text-muted">
              <span className="hand text-base text-deeprose dark:text-rose-200">“{ROMANTIC_LINES[0]}”</span>
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-500">Inside your room</p>
            <h2 className="display mt-3 text-3xl font-semibold text-ink sm:text-4xl">
              Everything you two keep, in one beautiful place
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Not a social network. No feeds, no followers, no likes from strangers — just the two of you, writing things
              down before they disappear.
            </p>
          </div>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={index * 0.03}>
              <article className="group h-full rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-rose-200 hover:shadow-lift">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-100/70 text-deeprose transition-colors group-hover:bg-rose-lavender group-hover:text-white dark:bg-rose-300/10 dark:text-rose-200">
                  <feature.icon className="size-5" />
                </span>
                <h3 className="display mt-4 text-[17px] font-semibold text-ink">{feature.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{feature.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="privacy" className="border-y border-[var(--line)] bg-[var(--elevated)]/70 py-16 lg:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-500">Privacy first</p>
              <h2 className="display mt-3 text-3xl font-semibold text-ink sm:text-4xl">Built so nobody else can read it</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                The most romantic thing software can do is keep a secret. Here is exactly how we do it — and where the
                limits are.
              </p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {PRIVACY.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05}>
                <div className="h-full rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-lavender-100/80 text-lavender-700 dark:bg-lavender-300/10 dark:text-lavender-200">
                    <item.icon className="size-5" />
                  </span>
                  <h3 className="display mt-4 text-[17px] font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.1}>
            <div className="mt-8 rounded-3xl border border-rose-200/70 bg-rose-50/60 p-5 text-[13px] leading-relaxed text-rose-900 dark:border-rose-300/20 dark:bg-rose-300/5 dark:text-rose-100">
              <strong className="font-semibold">An honest note on encryption.</strong> Diaries and letters are not yet
              end-to-end encrypted, so a server operator with infrastructure access could technically read stored content.
              We say this plainly instead of claiming otherwise. Encryption at rest, strict access scoping and audit logs
              protect your room today; client-side encryption of diary bodies is on the roadmap in the README.
            </div>
          </Reveal>
        </div>
      </section>

      <section id="install" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-500">Feels like an app</p>
              <h2 className="display mt-3 text-3xl font-semibold text-ink sm:text-4xl">Install Between Us on your phone</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                A built-in PWA manifest, offline fallback and optional push notifications mean your room is one tap from the
                home screen — on Android and iOS where supported.
              </p>
              <ol className="mt-6 space-y-3 text-sm text-muted">
                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[11px] font-semibold text-deeprose dark:bg-rose-300/10 dark:text-rose-200">
                    1
                  </span>
                  Open Between Us in Safari (iOS) or Chrome (Android).
                </li>
                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[11px] font-semibold text-deeprose dark:bg-rose-300/10 dark:text-rose-200">
                    2
                  </span>
                  Tap Share → “Add to Home Screen”, or the app menu → “Install app”.
                </li>
                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[11px] font-semibold text-deeprose dark:bg-rose-300/10 dark:text-rose-200">
                    3
                  </span>
                  Sign in once. Your room stays here, private, on both devices.
                </li>
              </ol>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="relative mx-auto w-full max-w-xs">
              <div className="rounded-[2.4rem] border border-[var(--line)] bg-[var(--surface)] p-3 shadow-lift">
                <div className="overflow-hidden rounded-[1.9rem] romantic-gradient p-4">
                  <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.2em] text-deeprose/70 dark:text-rose-100/70">
                    <span>Between Us</span>
                    <span>9:41</span>
                  </div>
                  <p className="hand mt-6 text-lg leading-snug text-ink">Good evening, you two ♡</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {["Diary", "Memories", "Streak", "Letters"].map((label) => (
                      <div
                        key={label}
                        className="rounded-2xl border border-white/60 bg-white/60 px-3 py-3 text-[11px] font-medium text-deeprose backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-rose-100"
                      >
                        {label}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-2xl bg-white/70 px-3 py-4 dark:bg-white/5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Together for</p>
                    <p className="display text-2xl font-semibold text-ink">412 days</p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-gradient-to-b from-rose-50/60 to-transparent py-16 dark:from-rose-300/5 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Reveal>
            <p className="hand text-lg text-deeprose dark:text-rose-200">{TAGLINE}</p>
            <h2 className="display mt-3 text-3xl font-semibold text-ink sm:text-4xl">
              Start the page you&apos;ll reread in ten years
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted">
              It takes two minutes to create your account. Your partner gets a private invitation — nothing is shared
              until you both say yes.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="shadow-glow">
                <Link href="/register">Create our room</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/about">Why we built this</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
