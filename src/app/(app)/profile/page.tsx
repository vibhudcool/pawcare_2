import { Cake, CalendarHeart, Flame, Heart, Mic, PenLine, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FeaturedAchievementPicker } from "@/components/dashboard/featured-achievement-picker";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { AchievementIcon } from "@/components/shared/achievement-icon";
import { MoodPill } from "@/components/shared/misc";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RARITY_STYLES } from "@/lib/constants";
import { formatDate, relationshipDuration } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { cn, displayName } from "@/lib/utils";
import { achievementGallery } from "@/services/achievements.service";
import { diaryStats } from "@/services/diary.service";
import { listVoiceMemories } from "@/services/voice.service";
import { memoryStats } from "@/services/memories.service";
import { todayMood } from "@/services/mood.service";
import { getStreakSummary } from "@/services/streak.service";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { user, room, profile, partner } = await requireCouple();
  const timezone = room.timezone || profile.timezone;

  const [gallery, streak, stats, memories, voices, mood] = await Promise.all([
    achievementGallery({ userId: user.id, room, timezone }),
    getStreakSummary(user.id, timezone),
    diaryStats(room, user.id),
    memoryStats(room),
    listVoiceMemories(room),
    todayMood(user.id, timezone),
  ]);

  const featured = gallery.items.find((item) => item.code === profile.featuredAchievement && item.unlocked);
  const startDate = room.relationshipStartDate ?? profile.relationshipStartDate ?? null;
  const duration = startDate ? relationshipDuration(startDate) : null;
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your profile"
        title={displayName(profile, user.name)}
        description="How you appear inside your own little world — nothing here is ever public on the internet."
        actions={
          <FeaturedAchievementPicker
            current={profile.featuredAchievement ?? null}
            achievements={gallery.items
              .filter((item) => item.unlocked)
              .map((item) => ({ code: item.code, name: item.name, rarity: item.rarity }))}
          />
        }
      />

      <div className="surface-card overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-rose-200 via-lavender-200 to-rose-100 dark:from-rose-400/20 dark:via-lavender-400/20 dark:to-rose-400/10" />
        <div className="px-5 pb-5">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-end gap-3">
              <div className="rounded-full border-4 border-[var(--surface)]">
                <UserAvatar name={profile.fullName || user.name} src={profile.avatarUrl} size="xl" />
              </div>
              <div className="pb-1">
                <h2 className="display text-xl font-semibold text-ink">{displayName(profile, user.name)}</h2>
                <p className="text-[12px] text-muted">
                  {profile.fullName} · with {partnerName} since {duration ? formatDate(room.connectedAt) : "recently"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {mood && <MoodPill mood={mood.mood} />}
              {featured && (
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]", RARITY_STYLES[featured.rarity].chip)}>
                  <AchievementIcon name={featured.icon} className="size-3" /> {featured.name}
                </span>
              )}
            </div>
          </div>

          {profile.bio && <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-muted">{profile.bio}</p>}

          <div className="mt-4 flex flex-wrap gap-2 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--elevated)] px-2.5 py-1">
              <CalendarHeart className="size-3" /> {duration ? `${duration.totalDays} days together` : "New here"}
            </span>
            {profile.dateOfBirth && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--elevated)] px-2.5 py-1">
                <Cake className="size-3" /> {new Date(profile.dateOfBirth).toLocaleDateString("en-GB", { month: "long", day: "numeric", timeZone: "UTC" })}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--elevated)] px-2.5 py-1">
              <Flame className="size-3" /> {streak.current}-day streak
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--elevated)] px-2.5 py-1">
              <Star className="size-3" /> {gallery.unlockedCount} achievements
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pages written" value={stats.mine} icon={PenLine} hint={`${stats.sharedMine} shared`} />
        <StatCard label="Memories" value={memories.total} icon={Heart} accent="rose" hint="Kept together" />
        <StatCard label="Voice notes" value={voices.filter((voice) => voice.userId === user.id).length} icon={Mic} accent="lavender" hint="In your own voice" />
        <StatCard label="Longest streak" value={`${streak.longest}d`} icon={Flame} accent="amber" hint="Your personal best" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="surface-card p-5">
          <h2 className="display text-base font-semibold text-ink">Edit your details</h2>
          <p className="mb-4 mt-0.5 text-[12px] text-muted">Your partner can also correct their own details — nobody can edit someone else&apos;s profile.</p>
          <ProfileEditor
            initial={{
              fullName: profile.fullName,
              nickname: profile.nickname ?? "",
              bio: profile.bio ?? "",
              timezone: profile.timezone,
              dateOfBirth: profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().slice(0, 10) : "",
              avatarUrl: profile.avatarUrl ?? null,
            }}
          />
        </div>

        <div className="space-y-4">
          <div className="surface-card p-5">
            <h2 className="display text-base font-semibold text-ink">{partnerName}</h2>
            <div className="mt-3 flex items-center gap-3">
              <UserAvatar name={partner.profile?.fullName ?? partner.user.name} src={partner.profile?.avatarUrl} size="lg" />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink">{partner.profile?.fullName ?? partner.user.name}</p>
                <p className="text-[11.5px] text-muted">{partner.profile?.bio ?? "No bio yet"}</p>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              Their private pages and moods stay invisible to you. What you see of them is what they chose to share.
            </p>
          </div>

          <div className="surface-card p-5">
            <h2 className="display text-base font-semibold text-ink">Recent badges</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {gallery.items
                .filter((item) => item.unlocked)
                .slice(0, 8)
                .map((item) => (
                  <span
                    key={item.code}
                    title={item.name}
                    className={cn("flex size-9 items-center justify-center rounded-xl ring-1", RARITY_STYLES[item.rarity].chip, RARITY_STYLES[item.rarity].ring)}
                  >
                    <AchievementIcon name={item.icon} className="size-4" />
                  </span>
                ))}
            </div>
            <Button asChild variant="ghost" size="sm" className="mt-3">
              <Link href="/achievements">See all badges</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
