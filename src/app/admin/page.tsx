import { Activity, HeartHandshake, LifeBuoy, MailCheck, PenLine, ShieldAlert, Sparkles, UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { GrowthBarChart } from "@/components/shared/charts";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, timeAgo } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import {
  dashboardStats,
  growthSeries,
  listAuditLogs,
  listAnnouncements,
  listTickets,
  pendingDeletionRequests,
  recentSignups,
  roomHealth,
  activitySeries,
} from "@/services/admin.service";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [stats, growth, health, audit, tickets, deletions, signups, announcements, activity] = await Promise.all([
    dashboardStats(),
    growthSeries(6),
    roomHealth(),
    listAuditLogs(8),
    listTickets(),
    pendingDeletionRequests(),
    recentSignups(5),
    listAnnouncements(true),
    activitySeries(14),
  ]);

  const conversion = stats.totalUsers === 0 ? 0 : Math.round((stats.activeRooms * 2 * 100) / stats.totalUsers);
  const openTickets = tickets.filter((ticket) => ticket.status !== "resolved");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Platform overview</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Aggregate health only. Individual diary entries, letters, moods and media are never exposed to this portal.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Members" value={stats.totalUsers} icon={Users} hint={`${stats.verifiedUsers} verified`} />
        <StatCard label="Active couples" value={stats.activeRooms} icon={HeartHandshake} accent="rose" hint={`${conversion}% paired`} />
        <StatCard label="Published pages" value={stats.diaryCount} icon={PenLine} accent="lavender" hint={`${stats.memoryCount} memories`} />
        <StatCard label="Open tickets" value={openTickets.length} icon={LifeBuoy} accent="amber" hint={`${deletions.length} deletion requests`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="surface-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="display text-base font-semibold text-ink">Growth, last 6 months</h2>
            <Badge variant="outline">{stats.newThisMonth} new this month</Badge>
          </div>
          <div className="mt-3">
            <GrowthBarChart data={growth.map((point) => ({ label: point.label, users: point.users, couples: point.couples, diaries: point.diaries }))} />
          </div>
        </section>

        <section className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <Activity className="size-4 text-emerald-500" /> Room health
          </h2>
          <ul className="mt-3 space-y-2 text-[12.5px]">
            <li className="flex items-center justify-between">
              <span className="text-muted">Duplicate pairs</span>
              <span className="font-medium text-ink">{health.duplicatePairs.length}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Rooms with wrong member count</span>
              <span className="font-medium text-ink">{health.roomsWithWrongSize.length}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Members in more than one room</span>
              <span className="font-medium text-ink">{health.membersWithMultipleRooms.length}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Pending invitations</span>
              <span className="font-medium text-ink">{stats.pendingInvitations}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Unverified accounts</span>
              <span className="font-medium text-ink">{stats.unverifiedUsers}</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Suspended accounts</span>
              <span className="font-medium text-ink">{stats.suspendedUsers}</span>
            </li>
          </ul>
          <p className="mt-3 text-[11px] text-muted">
            Writing activity, last {activity.length} days: {activity.reduce((total, day) => total + day.writers, 0)} member-days.
          </p>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <UserPlus className="size-4 text-rose-500" /> Newest members
          </h2>
          <ul className="mt-3 space-y-2.5">
            {signups.map((signup) => (
              <li key={signup.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                <Link href={`/admin/users/${signup.id}`} className="truncate text-ink hover:text-deeprose">
                  {signup.name}
                </Link>
                <span className="shrink-0 text-[10.5px] text-muted">{formatDate(signup.createdAt)}</span>
              </li>
            ))}
            {signups.length === 0 && <li className="text-[12px] text-muted">No signups yet.</li>}
          </ul>
          <Button asChild size="sm" variant="ghost" className="mt-3">
            <Link href="/admin/users">All members</Link>
          </Button>
        </section>

        <section className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <LifeBuoy className="size-4 text-amber-500" /> Support queue
          </h2>
          <ul className="mt-3 space-y-2.5">
            {openTickets.slice(0, 5).map((ticket) => (
              <li key={ticket._id} className="text-[12.5px]">
                <p className="truncate text-ink">{ticket.subject}</p>
                <p className="text-[10.5px] text-muted">
                  {ticket.category} · {timeAgo(ticket.createdAt)}
                </p>
              </li>
            ))}
            {openTickets.length === 0 && <li className="text-[12px] text-muted">Nothing waiting. Nice.</li>}
          </ul>
        </section>

        <section className="surface-card p-5">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <Sparkles className="size-4 text-lavender-500" /> Announcements
          </h2>
          <ul className="mt-3 space-y-2.5">
            {announcements.map((announcement) => (
              <li key={announcement._id} className="text-[12.5px]">
                <p className="truncate text-ink">{announcement.title}</p>
                <p className="text-[10.5px] text-muted">{announcement.level}</p>
              </li>
            ))}
            {announcements.length === 0 && <li className="text-[12px] text-muted">No active announcements.</li>}
          </ul>
        </section>
      </div>

      <section className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
            <ShieldAlert className="size-4 text-rose-500" /> Recent admin activity
          </h2>
          <Button asChild size="sm" variant="ghost">
            <Link href="/admin/audit-logs">Full audit log</Link>
          </Button>
        </div>
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {audit.map((entry) => (
            <li key={entry._id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[12px]">
              <span className="text-ink">
                <span className="font-medium">{entry.action}</span> on {entry.targetType}
              </span>
              <span className="text-[10.5px] text-muted">{timeAgo(entry.createdAt)}</span>
            </li>
          ))}
          {audit.length === 0 && <li className="py-2 text-[12px] text-muted">No admin actions recorded yet.</li>}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-4 text-[11.5px] text-muted">
        <MailCheck className="size-3.5" />
        Privacy note: this portal reads counts, statuses and timestamps. Opening a member&apos;s diary, letters, moods or
        media is not implemented anywhere in the admin surface.
      </div>
    </div>
  );
}
