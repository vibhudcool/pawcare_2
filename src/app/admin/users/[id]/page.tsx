import { ArrowLeft, EyeOff, IdCard, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { UserActions } from "@/components/admin/user-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, timeAgo } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { adminUserDetail } from "@/services/admin.service";

export const metadata: Metadata = { title: "Member detail" };

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const detail = await adminUserDetail(id);
  if (!detail) notFound();

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm">
        <Link href="/admin/users">
          <ArrowLeft className="size-4" /> All members
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="display text-2xl font-semibold text-ink">{detail.user.name}</h1>
          <p className="mt-1 text-[12.5px] text-muted">{detail.user.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {detail.user.emailVerified ? <Badge variant="success">verified</Badge> : <Badge variant="outline">unverified</Badge>}
            {detail.user.suspended && <Badge variant="danger">suspended</Badge>}
            {detail.user.role === "admin" && <Badge variant="lavender">admin</Badge>}
            {detail.user.twoFactorEnabled ? <Badge variant="default">2FA on</Badge> : <Badge variant="outline">2FA off</Badge>}
          </div>
        </div>
        <UserActions userId={detail.user.id} suspended={detail.user.suspended} role={detail.user.role} />
      </div>

      {detail.user.suspendedReason && (
        <p className="rounded-2xl border border-red-200 bg-red-50/60 p-3 text-[12px] text-red-700 dark:border-red-400/20 dark:bg-red-400/5 dark:text-red-300">
          Suspension reason: {detail.user.suspendedReason}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-[14px] font-semibold text-ink">
            <IdCard className="size-4 text-rose-500" /> Account
          </h2>
          <dl className="mt-3 space-y-2 text-[12.5px]">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Joined</dt>
              <dd className="text-ink">{formatDateTime(detail.user.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Timezone</dt>
              <dd className="text-ink">{detail.profileMeta?.timezone ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Onboarding</dt>
              <dd className="text-ink">{detail.profileMeta?.onboardingComplete ? "complete" : "incomplete"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Last active</dt>
              <dd className="text-ink">
                {detail.profileMeta?.lastActiveAt ? timeAgo(detail.profileMeta.lastActiveAt) : "never"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-[14px] font-semibold text-ink">
            <Lock className="size-4 text-lavender-500" /> Couple room
          </h2>
          {detail.room ? (
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Room</dt>
                <dd className="font-mono text-ink">{detail.room.roomCode}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Connected</dt>
                <dd className="text-ink">{formatDate(detail.room.connectedAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Partner</dt>
                <dd className="text-ink">
                  {detail.room.partnerId ? (
                    <Link href={`/admin/users/${detail.room.partnerId}`} className="hover:text-deeprose">
                      view member
                    </Link>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-[12.5px] text-muted">Not connected to a partner right now.</p>
          )}
        </section>

        <section className="surface-card p-5">
          <h2 className="display text-[14px] font-semibold text-ink">Activity counts</h2>
          <ul className="mt-3 space-y-2 text-[12.5px]">
            <li className="flex justify-between">
              <span className="text-muted">Diary pages (all statuses)</span>
              <span className="text-ink">{detail.counts.diaries}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted">Memories created</span>
              <span className="text-ink">{detail.counts.memories}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted">Achievements unlocked</span>
              <span className="text-ink">{detail.counts.achievements}</span>
            </li>
          </ul>
        </section>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-4 text-[11.5px] leading-relaxed text-muted">
        <EyeOff className="mt-0.5 size-3.5 shrink-0" />
        This page intentionally has no links to the member&apos;s diary, letters, moods or media. Those are private to the
        couple&apos;s room, and no admin capability exists in the codebase to open them. Suspensions, role changes and
        session revocations are recorded in the audit log with your admin id.
      </div>
    </div>
  );
}
