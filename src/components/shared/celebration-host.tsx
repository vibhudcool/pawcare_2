"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Heart, Sparkles, Trophy, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { acknowledgeCelebration } from "@/app/actions/celebrations";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RARITY_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Rarity } from "@/types";

export type CelebrationPayload = {
  key: string;
  title: string;
  message: string;
  type: "streak-milestone" | "achievement";
  milestone: number | null;
  rarity: Rarity;
  icon: string | null;
};

const HEART_COUNT = 18;
const CONFETTI_COUNT = 46;

export function CelebrationHost({ celebration }: { celebration: CelebrationPayload | null }) {
  const [dismissed, setDismissed] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const reduceMotion = useReducedMotion();
  const [, startTransition] = useTransition();
  const open = Boolean(celebration) && !dismissed;

  const dismiss = useCallback(() => {
    if (!celebration) return;
    setDismissed(true);
    startTransition(() => {
      void acknowledgeCelebration(celebration.key);
    });
  }, [celebration]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, dismiss]);

  useEffect(() => {
    if (!open || !soundOn || reduceMotion) return;
    // A soft two-note chime synthesised in the browser: no asset download,
    // no autoplay (the user explicitly opted into sound).
    try {
      const AudioContextCtor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) return;
      const context = new AudioContextCtor();
      [523.25, 659.25, 783.99].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.05 + index * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.9 + index * 0.14);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(context.currentTime + index * 0.14);
        oscillator.stop(context.currentTime + 1.2 + index * 0.14);
      });
      window.setTimeout(() => void context.close(), 2200);
    } catch {
      /* audio is optional */
    }
  }, [open, soundOn, reduceMotion]);

  const hearts = useMemo(
    () =>
      Array.from({ length: HEART_COUNT }, (_, index) => ({
        id: index,
        left: `${(index * 37) % 96}%`,
        delay: (index % 7) * 0.35,
        duration: 6.5 + (index % 5),
        size: 10 + ((index * 7) % 16),
      })),
    [],
  );

  const confetti = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, index) => ({
        id: index,
        left: `${(index * 53) % 100}%`,
        delay: (index % 11) * 0.12,
        duration: 2.6 + ((index * 3) % 18) / 10,
        rotate: (index * 47) % 360,
        color: ["#E8A0BF", "#B8A4E3", "#A64D79", "#F7C948", "#8FD9C2"][index % 5],
        width: 6 + (index % 4) * 2,
        height: 10 + (index % 3) * 4,
      })),
    [],
  );

  if (!celebration) return null;
  const rarity = RARITY_STYLES[celebration.rarity] ?? RARITY_STYLES.common;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={celebration.title}
        >
          <div className="absolute inset-0 bg-midnight/80 backdrop-blur-md" onClick={dismiss} />

          {!reduceMotion && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {confetti.map((piece) => (
                <motion.span
                  key={piece.id}
                  className="absolute top-[-6%] rounded-[2px]"
                  style={{ left: piece.left, width: piece.width, height: piece.height, background: piece.color }}
                  initial={{ y: "-10vh", rotate: 0, opacity: 0 }}
                  animate={{ y: "110vh", rotate: piece.rotate, opacity: [0, 1, 1, 0] }}
                  transition={{ duration: piece.duration, delay: piece.delay, ease: "easeIn", repeat: Infinity }}
                />
              ))}
              {hearts.map((heart) => (
                <motion.span
                  key={heart.id}
                  className="absolute text-rose-300/70"
                  style={{ left: heart.left, fontSize: heart.size }}
                  initial={{ y: "108vh", opacity: 0 }}
                  animate={{ y: "-12vh", opacity: [0, 0.9, 0] }}
                  transition={{ duration: heart.duration, delay: heart.delay, repeat: Infinity, ease: "linear" }}
                >
                  <Heart className="fill-current" style={{ width: heart.size, height: heart.size }} />
                </motion.span>
              ))}
            </div>
          )}

          <motion.div
            className="relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/15 bg-[var(--surface)] p-7 text-center shadow-lift sm:p-9"
            initial={{ scale: 0.9, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 22 }}
          >
            <button
              type="button"
              onClick={dismiss}
              className="absolute right-4 top-4 rounded-full p-1.5 text-muted transition-colors hover:bg-rose-50 hover:text-ink dark:hover:bg-white/5"
              aria-label="Close celebration"
            >
              <X className="size-4" />
            </button>

            <div className="mx-auto flex justify-center">
              <motion.span
                className={cn(
                  "relative flex size-24 items-center justify-center rounded-full bg-rose-lavender text-white ring-4",
                  rarity.ring,
                )}
                animate={reduceMotion ? undefined : { scale: [1, 1.06, 1] }}
                transition={{ duration: 2.4, repeat: Infinity }}
              >
                <Trophy className="size-10" />
                <span className="absolute -right-1 -top-1 flex size-8 items-center justify-center rounded-full bg-white text-deeprose shadow">
                  <Sparkles className="size-4" />
                </span>
              </motion.span>
            </div>

            <Badge className={cn("mt-5", rarity.chip)}>{rarity.label}</Badge>
            <h2 className="display mt-3 text-2xl font-semibold text-ink sm:text-3xl">{celebration.title}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">{celebration.message}</p>

            {celebration.milestone && (
              <div className="mt-6 rounded-3xl border border-rose-200/60 bg-rose-50/70 py-5 dark:border-rose-300/20 dark:bg-rose-300/5">
                <p className="text-[11px] uppercase tracking-[0.22em] text-rose-500">Consecutive days</p>
                <p className="display mt-1 text-5xl font-semibold text-deeprose dark:text-rose-200">
                  {celebration.milestone}
                </p>
                <p className="mt-1 text-xs text-muted">and counting</p>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Button asChild onClick={dismiss}>
                <Link href={celebration.type === "achievement" ? "/achievements" : "/streaks"}>
                  View {celebration.type === "achievement" ? "achievement" : "streak"} <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="secondary" onClick={dismiss}>
                Continue writing
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setSoundOn((value) => !value)}
              className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] text-muted transition-colors hover:text-ink"
            >
              {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              {soundOn ? "Sound on" : "Sound off"}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
