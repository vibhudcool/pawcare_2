import { LifeBuoy } from "lucide-react";
import type { Metadata } from "next";

import { TicketResolver } from "@/components/admin/admin-forms";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { getUserById } from "@/services/profiles.service";
import { listTickets } from "@/services/admin.service";

export const metadata: Metadata = { title: "Support" };

export default async function AdminSupportPage() {
  await requireAdmin();
  const tickets = await listTickets();
  const withMembers = await Promise.all(
    tickets.map(async (ticket) => ({ ticket, member: await getUserById(ticket.userId) })),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Support</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Members write to you here. Never ask for a password, and never request private diary content to debug an issue.
        </p>
      </div>

      <div className="space-y-3">
        {withMembers.map(({ ticket, member }) => (
          <article key={ticket._id} className="surface-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13.5px] font-medium text-ink">{ticket.subject}</p>
              <Badge variant={ticket.status === "resolved" ? "success" : ticket.status === "in-progress" ? "default" : "outline"}>
                {ticket.status}
              </Badge>
              <Badge variant="neutral">{ticket.category}</Badge>
              <span className="ml-auto text-[10.5px] text-muted">
                {member ? `${member.name} · ${member.email}` : ticket.userId} · {formatDate(ticket.createdAt)}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-[12.5px] leading-relaxed text-muted">{ticket.message}</p>
            {ticket.adminNote && (
              <p className="mt-2 rounded-lg bg-[var(--elevated)] p-2 text-[11.5px] text-ink">Last reply: {ticket.adminNote}</p>
            )}
            <TicketResolver ticketId={ticket._id} />
          </article>
        ))}
        {tickets.length === 0 && (
          <div className="surface-card flex flex-col items-center gap-2 p-10 text-center">
            <LifeBuoy className="size-5 text-muted" />
            <p className="text-[13px] text-muted">No support messages yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
