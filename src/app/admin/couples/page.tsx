import { HeartHandshake } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { adminCouples, adminInvitations, roomHealth } from "@/services/admin.service";

export const metadata: Metadata = { title: "Couples" };

export default async function AdminCouplesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const [couples, invitations, health] = await Promise.all([adminCouples(page), adminInvitations(1), roomHealth()]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Couple rooms</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Rooms have exactly two members by construction. Counts only — the contents of a room are never visible here.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="surface-card p-4">
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Rooms</p>
          <p className="display mt-1 text-xl font-semibold text-ink">{couples.total}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Health</p>
          <p className="display mt-1 text-xl font-semibold text-ink">
            {health.healthy ? "Clean" : `${health.duplicatePairs.length + health.membersWithMultipleRooms.length} issues`}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Pending invitations</p>
          <p className="display mt-1 text-xl font-semibold text-ink">{invitations.items.filter((item) => item.status === "pending").length}</p>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[12.5px]">
            <thead className="bg-[var(--elevated)]/70 text-[10.5px] uppercase tracking-[0.12em] text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Room</th>
                <th className="px-4 py-2.5 font-medium">Members</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Connected</th>
                <th className="px-4 py-2.5 font-medium">Published pages</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {couples.items.map((room) => (
                <tr key={room._id} className="hover:bg-[var(--elevated)]/40">
                  <td className="px-4 py-3 font-mono text-[11.5px] text-muted">{room.roomCode}</td>
                  <td className="px-4 py-3">
                    {room.membersResolved.map((member) => (
                      <Link key={member.id} href={`/admin/users/${member.id}`} className="block text-ink hover:text-deeprose">
                        {member.name}
                      </Link>
                    ))}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={room.status === "active" ? "success" : "outline"}>{room.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDate(room.connectedAt)}</td>
                  <td className="px-4 py-3 text-muted">{room.entryCount}</td>
                </tr>
              ))}
              {couples.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted">
                    <HeartHandshake className="mx-auto mb-2 size-5" /> No rooms yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <section className="surface-card p-5">
        <h2 className="display text-[14px] font-semibold text-ink">Recent invitations</h2>
        <ul className="mt-3 space-y-2 text-[12px]">
          {invitations.items.slice(0, 8).map((invitation) => (
            <li key={invitation._id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink">
                {invitation.fromName} → {invitation.toEmailMasked}
              </span>
              <span className="text-[10.5px] text-muted">
                {invitation.status} · {formatDate(invitation.createdAt)}
              </span>
            </li>
          ))}
          {invitations.items.length === 0 && <li className="text-muted">No invitations sent yet.</li>}
        </ul>
      </section>
    </div>
  );
}
