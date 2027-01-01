"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { MEMORY_CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Memory } from "@/types";

export type GalleryMemory = Omit<Memory, "date" | "createdAt" | "updatedAt"> & {
  date: string;
  createdAt: string;
  updatedAt: string;
};

export function MemoryGallery({ memories }: { memories: GalleryMemory[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = usePrefersReducedMotion();
  const active = activeIndex === null ? null : memories[activeIndex];

  useEffect(() => {
    if (activeIndex === null) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((index) => (index === null ? null : (index + 1) % memories.length));
      if (event.key === "ArrowLeft")
        setActiveIndex((index) => (index === null ? null : (index - 1 + memories.length) % memories.length));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [activeIndex, memories.length]);

  if (memories.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--line)] bg-[var(--elevated)]/60 px-6 py-14 text-center">
        <p className="display text-lg font-semibold text-ink">No memories here yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
          The first one is the sweetest: a photo, a date, and one sentence about why it mattered.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>*]:mb-3">
        {memories.map((memory, index) => {
          const image = memory.media.find((item) => item.kind === "image");
          return (
            <button
              key={memory._id}
              type="button"
              onClick={() => setActiveIndex(index)}
              className="polaroid group block w-full break-inside-avoid text-left"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-rose-50 dark:bg-rose-300/5">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image.url} alt={memory.title} className="size-full object-cover" loading="lazy" />
                ) : (
                  <span className="flex size-full items-center justify-center text-4xl">
                    {MEMORY_CATEGORY_LABELS[memory.category]?.emoji ?? "💞"}
                  </span>
                )}
                {memory.isFavorite && (
                  <span className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-amber-500 shadow">
                    <Star className="size-3.5 fill-current" />
                  </span>
                )}
                {memory.media.length > 1 && (
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white">
                    +{memory.media.length - 1}
                  </span>
                )}
              </div>
              <p className="hand mt-2 truncate px-1 text-[15px] text-ink">{memory.title}</p>
              <p className="px-1 text-[10.5px] uppercase tracking-[0.12em] text-muted">
                {formatDate(memory.date)}
                {memory.location ? ` · ${memory.location}` : ""}
              </p>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-midnight/90 p-4 backdrop-blur"
            onClick={() => setActiveIndex(null)}
          >
            <button
              type="button"
              className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white"
              onClick={() => setActiveIndex(null)}
              aria-label="Close viewer"
            >
              <X className="size-5" />
            </button>
            {memories.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveIndex((index) => (index === null ? null : (index - 1 + memories.length) % memories.length));
                  }}
                  className="absolute left-3 rounded-full bg-white/10 p-2 text-white sm:left-8"
                  aria-label="Previous memory"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveIndex((index) => (index === null ? null : (index + 1) % memories.length));
                  }}
                  className="absolute right-3 rounded-full bg-white/10 p-2 text-white sm:right-8"
                  aria-label="Next memory"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0 }}
              animate={reduceMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { scale: 0.97, opacity: 0 }}
              className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[var(--surface)] p-4 sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              {active.media[0] ? (
                active.media[0].kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={active.media[0].url}
                    alt={active.title}
                    className="max-h-[60vh] w-full rounded-2xl object-contain bg-black/5"
                  />
                ) : active.media[0].kind === "video" ? (
                  <video src={active.media[0].url} controls className="w-full rounded-2xl" />
                ) : (
                  <audio src={active.media[0].url} controls className="w-full" />
                )
              ) : null}
              <div className="mt-4">
                <p className="text-[11px] uppercase tracking-[0.16em] text-rose-500">
                  {MEMORY_CATEGORY_LABELS[active.category]?.label}
                </p>
                <h3 className="display mt-1 text-xl font-semibold text-ink">{active.title}</h3>
                <p className="mt-1 text-[12px] text-muted">
                  {formatDate(active.date)}
                  {active.location ? ` · ${active.location}` : ""}
                </p>
                {active.description && (
                  <p className="diary-prose mt-3 whitespace-pre-wrap text-[14px] leading-relaxed text-ink/90">
                    {active.description}
                  </p>
                )}
                {active.media.length > 1 && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {active.media.slice(1).map((item, index) => (
                      <div key={`${item.url}-${index}`} className="overflow-hidden rounded-xl border border-[var(--line)]">
                        {item.kind === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.url} alt="" className="aspect-square size-full object-cover" />
                        ) : (
                          <span className="flex aspect-square items-center justify-center bg-[var(--elevated)] text-xs text-muted">
                            {item.kind}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function MemoryFilterBar({
  categories,
  activeCategory,
  activeFilter,
}: {
  categories: Array<{ value: string; label: string; emoji: string }>;
  activeCategory: string | null;
  activeFilter: string | null;
}) {
  const build = (overrides: Record<string, string | null>) => {
    const params = new URLSearchParams();
    const merged = { category: activeCategory, filter: activeFilter, ...overrides };
    Object.entries(merged).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const query = params.toString();
    return `/memories${query ? `?${query}` : ""}`;
  };

  return (
    <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-1">
      <a
        href={build({ category: null, filter: null })}
        className={cn(
          "whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
          !activeCategory && !activeFilter
            ? "border-transparent bg-deeprose text-white"
            : "border-[var(--line)] text-muted hover:border-rose-300 hover:text-deeprose",
        )}
      >
        All
      </a>
      <a
        href={build({ filter: "favorites" })}
        className={cn(
          "whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
          activeFilter === "favorites"
            ? "border-transparent bg-amber-400 text-white"
            : "border-[var(--line)] text-muted hover:border-rose-300 hover:text-deeprose",
        )}
      >
        ★ Favourites
      </a>
      {categories.map((category) => (
        <a
          key={category.value}
          href={build({ category: category.value, filter: null })}
          className={cn(
            "whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
            activeCategory === category.value
              ? "border-transparent bg-deeprose text-white"
              : "border-[var(--line)] text-muted hover:border-rose-300 hover:text-deeprose",
          )}
        >
          {category.emoji} {category.label}
        </a>
      ))}
    </div>
  );
}
