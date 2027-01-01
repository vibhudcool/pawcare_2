import { LifeBuoy, Lock, Mail } from "lucide-react";
import type { Metadata } from "next";

import { SupportForm } from "@/components/settings/support-form";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/session";
import { listTickets } from "@/services/admin.service";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Support" };
export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const user = await requireUser();
  const tickets = (await listTickets()).filter((ticket) => ticket.userId === user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Support"
        title="We are real people"
        description="Tell us what is broken or confusing. Replies arrive by email, and support never needs your password."
        actions={<LifeBuoy className="size-5 text-rose-400" />}
      />

      <div className="surface-card p-5">
        <SupportForm />
      </div>

      <section className="surface-card p-5">
        <h2 className="display flex items-center gap-2 text-base font-semibold text-ink">
          <Mail className="size-4 text-rose-500" /> Your messages
        </h2>
        {tickets.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-muted">No messages yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {tickets.map((ticket) => (
              <li key={ticket._id} className="rounded-xl border border-[var(--line)] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-medium text-ink">{ticket.subject}</p>
                  <Badge variant={ticket.status === "resolved" ? "success" : ticket.status === "in-progress" ? "default" : "outline"}>
                    {ticket.status}
                  </Badge>
                  <span className="ml-auto text-[10.5px] text-muted">{formatDate(ticket.createdAt)}</span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{ticket.message}</p>
                {ticket.adminNote && (
                  <p className="mt-2 rounded-lg bg-[var(--elevated)] p-2 text-[11.5px] text-ink">
                    Team reply: {ticket.adminNote}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        Support staff can see your account metadata and this message, but never your diary, letters, media or moods. If a
        bug requires your content to reproduce, we will ask you to export and attach it yourself.
      </p>
    </div>
  );
}
