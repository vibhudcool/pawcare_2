"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { sendAffectionAction } from "@/app/actions/engagement";
import { AFFECTION_OPTIONS } from "@/lib/constants";

export function AffectionPanel({ partnerName }: { partnerName: string }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [pending, startTransition] = useTransition();
  const [burst, setBurst] = useState<string | null>(null);

  const send = (type: string, label: string, emoji: string) => {
    setBurst(emoji);
    window.setTimeout(() => setBurst(null), 1600);
    startTransition(async () => {
      const result = await sendAffectionAction({ type });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`${label} sent to ${partnerName}`);
      router.refresh();
    });
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {burst && (
          <motion.div
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-5xl"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={
              reduce
                ? { opacity: 1 }
                : { opacity: [0, 1, 1, 0], scale: [0.6, 1.15, 1, 1.4], y: [0, -20, -40, -70] }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6 }}
          >
            {burst}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {AFFECTION_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={pending}
            onClick={() => send(option.value, option.label, option.emoji)}
            className="flex flex-col items-center gap-1 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/70 px-1 py-2.5 text-[10.5px] font-medium text-muted transition-all hover:-translate-y-0.5 hover:border-rose-300 hover:text-deeprose disabled:opacity-60"
            title={option.label}
          >
            <span className="text-lg" aria-hidden="true">
              {option.emoji}
            </span>
            <span className="text-center leading-tight">{option.label.replace("Virtual ", "")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
