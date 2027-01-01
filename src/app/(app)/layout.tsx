import { redirect } from "next/navigation";

import { AppShell } from "@/components/shell/app-shell";
import { CelebrationHost, type CelebrationPayload } from "@/components/shared/celebration-host";
import { bootstrap } from "@/lib/bootstrap";
import { ensureProfile } from "@/services/profiles.service";
import { requireUser } from "@/lib/session";
import { getActiveRoom, getPartner } from "@/services/couple.service";
import { unreadCount } from "@/services/notifications.service";
import { pendingCelebration } from "@/services/celebrations.service";
import { getSettings, featureEnabled } from "@/services/settings.service";
import { listAnnouncements } from "@/services/admin.service";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await bootstrap();
  const user = await requireUser();
  const profile = await ensureProfile(user);
  if (!profile.onboardingComplete) redirect("/onboarding");

  const [room, unread, settings, celebration, announcements] = await Promise.all([
    getActiveRoom(user.id),
    unreadCount(user.id),
    getSettings(),
    pendingCelebration(user.id),
    listAnnouncements(true),
  ]);

  const partner = room ? await getPartner(room, user.id) : null;
  const activeAnnouncement = announcements.find((item) => {
    const now = new Date();
    if (item.startsAt && new Date(item.startsAt) > now) return false;
    if (item.endsAt && new Date(item.endsAt) < now) return false;
    return true;
  });

  let banner: { message: string; level: "info" | "warning" } | null = null;
  if (settings.maintenanceMode && user.role !== "admin") {
    banner = { message: settings.maintenanceMessage || "Between Us is under maintenance.", level: "warning" };
  } else if (activeAnnouncement) {
    banner = { message: `${activeAnnouncement.title} — ${activeAnnouncement.body}`, level: "info" };
  } else if (!user.emailVerified) {
    banner = {
      message: "Verify your email so your partner can safely find you and requests can reach you.",
      level: "info",
    };
  } else if (settings.announcementBanner) {
    banner = { message: settings.announcementBanner, level: "info" };
  }

  const celebrationPayload: CelebrationPayload | null = celebration
    ? {
        key: celebration.celebrationKey,
        title: celebration.title,
        message: celebration.message,
        type: celebration.type,
        milestone: celebration.milestone ?? null,
        rarity: celebration.rarity ?? "rare",
        icon: celebration.badgeIcon ?? null,
      }
    : null;

  void featureEnabled;

  return (
    <AppShell
      user={{
        name: user.name,
        email: user.email,
        image: profile.avatarUrl ?? user.image ?? null,
        role: user.role ?? "user",
        emailVerified: Boolean(user.emailVerified),
        nickname: profile.nickname ?? null,
        partnerName: partner?.profile?.nickname ?? partner?.user.name ?? null,
        roomCode: room?.roomCode ?? null,
      }}
      unreadCount={unread}
      banner={banner}
    >
      {children}
      <CelebrationHost celebration={celebrationPayload} />
    </AppShell>
  );
}
