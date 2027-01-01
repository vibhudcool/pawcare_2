import { KeyRound, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  AppearancePanel,
  DangerPanel,
  DataPanel,
  NotificationPanel,
  PrivacyPanel,
  RelationshipPanel,
} from "@/components/settings/settings-panels";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { authConfigSummary } from "@/lib/auth";
import { getPreferences } from "@/services/notifications.service";
import { getSettings } from "@/services/settings.service";
import { TwoFactorPanel } from "@/components/settings/two-factor-panel";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { user, room, profile, partner } = await requireCouple();
  const [preferences, settings] = await Promise.all([getPreferences(user.id), getSettings()]);
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="Settings"
        title="Your controls"
        description="Everything about how Between Us behaves for you — privacy, notifications, your room, and your data."
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline">{authConfigSummary.googleEnabled ? "Google sign-in on" : "Email sign-in"}</Badge>
            <Badge variant="outline">{authConfigSummary.mailEnabled ? "Email delivery on" : "Dev mail outbox"}</Badge>
          </div>
        }
      />

      <AppearancePanel />
      <PrivacyPanel privacy={profile.privacy} />
      <NotificationPanel preferences={preferences} />
      <RelationshipPanel
        timezone={room.timezone || profile.timezone}
        relationshipStartDate={
          (room.relationshipStartDate ?? profile.relationshipStartDate)
            ? new Date(room.relationshipStartDate ?? profile.relationshipStartDate!).toISOString().slice(0, 10)
            : ""
        }
        anniversaryDate={
          (room.anniversaryDate ?? profile.anniversaryDate)
            ? new Date(room.anniversaryDate ?? profile.anniversaryDate!).toISOString().slice(0, 10)
            : ""
        }
        partnerName={partnerName}
      />
      <DataPanel />
      <DangerPanel />
      <TwoFactorPanel enabled={Boolean((user as { twoFactorEnabled?: boolean }).twoFactorEnabled)} />


      <section className="surface-card p-5">
        <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
          <ShieldCheck className="size-4 text-emerald-500" /> Security &amp; honesty
        </h2>
        <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted">
          <li>· Sessions are HttpOnly, SameSite=Lax, and rotated; authorization is re-checked on the server for every page, action and route.</li>
          <li>· Two-factor authentication uses Better Auth&apos;s reviewed implementation with TOTP and one-time backup codes.</li>
          <li>
            · Content is stored encrypted at rest by the database provider, but it is <strong>not end-to-end encrypted</strong>:
            a server operator can technically read stored entries. See the{" "}
            <Link href="/privacy" className="text-deeprose hover:underline dark:text-rose-200">
              privacy page
            </Link>
            .
          </li>
          <li>· Admins can see counts and metadata only. They cannot open your diary, letters, media or moods.</li>
          {settings.maintenanceMode && <li>· The platform is currently in maintenance mode: {settings.maintenanceMessage}</li>}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/support">
            <KeyRound className="size-4" /> Something wrong? Contact support
          </Link>
        </Button>
      </div>
    </div>
  );
}
