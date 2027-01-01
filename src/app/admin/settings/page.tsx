import type { Metadata } from "next";

import { PlatformSettingsForm } from "@/components/admin/admin-forms";
import { Badge } from "@/components/ui/badge";
import { authConfigSummary } from "@/lib/auth";
import { backendName } from "@/lib/db";
import { isPushConfigured } from "@/lib/push";
import { requireAdmin } from "@/lib/session";
import { getSettings } from "@/services/settings.service";
import { pendingDeletionRequests, systemHealth } from "@/services/admin.service";

export const metadata: Metadata = { title: "Platform" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  const [health, deletions] = await Promise.all([systemHealth(settings), pendingDeletionRequests()]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Platform settings</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Maintenance mode and registration control. Changes are audited and take effect on the next request.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section className="surface-card p-5">
          <h2 className="display mb-3 text-[14px] font-semibold text-ink">Controls</h2>
          <PlatformSettingsForm
            initial={{
              maintenanceMode: settings.maintenanceMode,
              maintenanceMessage: settings.maintenanceMessage,
              registrationsOpen: settings.registrationsOpen,
              announcementBanner: settings.announcementBanner ?? "",
            }}
          />
        </section>

        <section className="surface-card p-5">
          <h2 className="display mb-3 text-[14px] font-semibold text-ink">Environment</h2>
          <ul className="space-y-2 text-[12px]">
            <li className="flex items-center justify-between">
              <span className="text-muted">Database backend</span>
              <Badge variant="neutral">{backendName()}</Badge>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Email delivery</span>
              <Badge variant={authConfigSummary.mailEnabled ? "success" : "warning"}>
                {authConfigSummary.mailEnabled ? "Resend" : "dev outbox"}
              </Badge>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Google sign-in</span>
              <Badge variant={authConfigSummary.googleEnabled ? "success" : "outline"}>
                {authConfigSummary.googleEnabled ? "enabled" : "off"}
              </Badge>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Web push</span>
              <Badge variant={isPushConfigured() ? "success" : "outline"}>{isPushConfigured() ? "configured" : "off"}</Badge>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Media storage</span>
              <Badge variant={health.media.includes("Cloudinary") ? "success" : "warning"}>{health.media}</Badge>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Active sessions</span>
              <span className="text-ink">{health.sessionCount}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Node</span>
              <span className="text-ink">{health.nodeVersion}</span>
            </li>
          </ul>
          <p className="mt-3 text-[11px] text-muted">
            Checked at {new Date(health.checkedAt).toLocaleTimeString("en-GB")} · uptime {Math.round(health.uptimeSeconds / 60)} min
          </p>
        </section>
      </div>

      <section className="surface-card p-5">
        <h2 className="display text-[14px] font-semibold text-ink">Pending account deletions</h2>
        {deletions.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-muted">No requests waiting.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-[12.5px]">
            {deletions.map((request) => (
              <li key={request._id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink">{request.email}</span>
                <span className="text-[10.5px] text-muted">{request.reason ?? "no reason given"}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          Deletions are processed by an operator following the documented runbook (export, then purge). They are
          intentionally not one-click here.
        </p>
      </section>
    </div>
  );
}
