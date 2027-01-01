import { Lock, Sparkles, Trophy } from "lucide-react";
import type { Metadata } from "next";

import { FeaturedAchievementPicker } from "@/components/dashboard/featured-achievement-picker";
import { AchievementIcon } from "@/components/shared/achievement-icon";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ACHIEVEMENT_CATEGORY_LABELS, RARITY_STYLES } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { cn } from "@/lib/utils";
import { achievementGallery } from "@/services/achievements.service";

export const metadata: Metadata = { title: "Achievements" };
export const dynamic = "force-dynamic";

export default async function AchievementsPage() {
  const { user, room, profile } = await requireCouple();
  const timezone = room.timezone || profile.timezone;
  const gallery = await achievementGallery({ userId: user.id, room, timezone });

  const categories = [...new Set(gallery.items.map((item) => item.category))];
  const unlockedList = gallery.items
    .filter((item) => item.unlocked)
    .sort((a, b) => (b.unlockedAt?.getTime() ?? 0) - (a.unlockedAt?.getTime() ?? 0));
  const featured = gallery.items.find((item) => item.code === profile.featuredAchievement);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Achievements"
        title="Badges worth keeping"
        description="Permanent, automatically awarded, and impossible to buy. Every 30-day streak milestone also triggers a full-screen celebration."
        actions={
          <FeaturedAchievementPicker
            current={profile.featuredAchievement ?? null}
            achievements={unlockedList.map((item) => ({ code: item.code, name: item.name, rarity: item.rarity }))}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Unlocked" value={`${gallery.unlockedCount}/${gallery.totalCount}`} icon={Trophy} hint="Lifetime unlocks" />
        <StatCard label="Longest streak" value={`${gallery.metrics.streakLongest}d`} icon={Sparkles} accent="amber" hint="Your best run" />
        <StatCard label="Diaries" value={gallery.metrics.diaryCount} icon={Trophy} accent="lavender" hint="Published pages" />
        <StatCard label="Memories" value={gallery.metrics.memoryCount} icon={Trophy} accent="emerald" hint="Collected together" />
      </div>

      {featured && (
        <div className={cn("surface-card flex items-center gap-4 border-rose-200/60 p-5", RARITY_STYLES[featured.rarity].glow)}>
          <span className={cn("flex size-14 items-center justify-center rounded-2xl ring-2", RARITY_STYLES[featured.rarity].chip, RARITY_STYLES[featured.rarity].ring)}>
            <AchievementIcon name={featured.icon} className="size-6" />
          </span>
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-rose-500">Featured badge</p>
            <p className="display text-lg font-semibold text-ink">{featured.name}</p>
            <p className="text-[12px] text-muted">
              {RARITY_STYLES[featured.rarity].label} · unlocked {featured.unlockedAt ? formatDate(featured.unlockedAt) : ""}
            </p>
          </div>
        </div>
      )}

      {categories.map((category) => (
        <section key={category} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="display text-base font-semibold text-ink">{ACHIEVEMENT_CATEGORY_LABELS[category]}</h2>
            <Badge variant="outline">
              {gallery.items.filter((item) => item.category === category && item.unlocked).length} /{" "}
              {gallery.items.filter((item) => item.category === category).length}
            </Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.items
              .filter((item) => item.category === category)
              .map((item) => {
                const rarity = RARITY_STYLES[item.rarity];
                return (
                  <article
                    key={item.code}
                    className={cn(
                      "surface-card relative flex gap-3 p-4 transition-all",
                      item.unlocked ? "hover:-translate-y-0.5 hover:shadow-lift" : "opacity-80",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1",
                        item.unlocked ? rarity.chip : "bg-[var(--elevated)] text-muted ring-[var(--line)]",
                        item.unlocked && rarity.ring,
                      )}
                    >
                      {item.unlocked ? <AchievementIcon name={item.icon} className="size-5" /> : <Lock className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="display text-[14.5px] font-semibold leading-tight text-ink">{item.name}</h3>
                        <span className={cn("rounded-full px-2 py-0.5 text-[9.5px] uppercase tracking-wide", rarity.chip)}>
                          {rarity.label}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-snug text-muted">{item.description}</p>
                      {item.unlocked ? (
                        <p className="mt-2 text-[10.5px] uppercase tracking-wide text-emerald-600 dark:text-emerald-300">
                          Unlocked {item.unlockedAt ? formatDate(item.unlockedAt) : ""}
                        </p>
                      ) : (
                        <div className="mt-2">
                          <Progress value={item.progress} className="h-1.5" />
                          <p className="mt-1 text-[10.5px] text-muted">{item.progress}% there</p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
