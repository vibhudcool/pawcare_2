import type { Metadata } from "next";

import { AchievementToggle } from "@/components/admin/admin-forms";
import { AchievementIcon } from "@/components/shared/achievement-icon";
import { Badge } from "@/components/ui/badge";
import { RARITY_STYLES } from "@/lib/constants";
import { requireAdmin } from "@/lib/session";
import { adminAchievements } from "@/services/admin.service";

export const metadata: Metadata = { title: "Achievements" };

export default async function AdminAchievementsPage() {
  await requireAdmin();
  const achievements = await adminAchievements();
  const byCategory = new Map<string, typeof achievements>();
  for (const achievement of achievements) {
    byCategory.set(achievement.category, [...(byCategory.get(achievement.category) ?? []), achievement]);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Achievement catalogue</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Conditions are evaluated server-side against trusted counters. Disabling one removes it from the gallery without
          deleting anyone&apos;s history.
        </p>
      </div>

      {[...byCategory.entries()].map(([category, items]) => (
        <section key={category} className="space-y-2">
          <div className="flex items-center gap-2">
            <h2 className="display text-[14px] font-semibold capitalize text-ink">{category}</h2>
            <Badge variant="outline">{items.length}</Badge>
          </div>
          <div className="surface-card divide-y divide-[var(--line)]">
            {items.map((achievement) => (
              <div key={achievement._id} className="flex flex-wrap items-center gap-3 p-3.5">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${RARITY_STYLES[achievement.rarity].chip} ${RARITY_STYLES[achievement.rarity].ring}`}>
                  <AchievementIcon name={achievement.icon} className="size-4" />
                </span>
                <div className="min-w-[12rem] flex-1">
                  <p className="text-[13px] font-medium text-ink">{achievement.name}</p>
                  <p className="text-[11.5px] text-muted">{achievement.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted">
                  <Badge variant="neutral">{achievement.rarity}</Badge>
                  <span className="rounded-full bg-[var(--elevated)] px-2 py-0.5 font-mono">
                    {achievement.conditionType} ≥ {achievement.threshold}
                  </span>
                  {achievement.isMilestone && <Badge variant="lavender">milestone</Badge>}
                  {achievement.enabled ? <Badge variant="success">enabled</Badge> : <Badge variant="outline">off</Badge>}
                </div>
                <AchievementToggle code={achievement.code} enabled={achievement.enabled} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
