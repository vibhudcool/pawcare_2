import { HeartHandshake, Mail, ShieldCheck, UserCheck } from "lucide-react";
import type { Metadata } from "next";

import { ConnectPartnerClient } from "@/components/couple/connect-partner-client";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveRoom, incomingInvitations, invitationByToken, sentInvitations, getPartner } from "@/services/couple.service";
import { getUserById } from "@/services/profiles.service";

export const metadata: Metadata = { title: "Connect with your partner" };
export const dynamic = "force-dynamic";

export default async function ConnectPartnerPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const { user, profile } = await requireOnboardedUser();
  const params = await searchParams;
  const room = await getActiveRoom(user.id);

  if (room) {
    const partner = await getPartner(room, user.id);
    return (
      <div className="space-y-6">
        <PageHeader title="You're already connected" description="Your private room is active." eyebrow="Partner" />
        <div className="surface-card flex items-center gap-4 p-6">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            <UserCheck className="size-6" />
          </span>
          <div>
            <p className="display text-lg font-semibold text-ink">{partner?.profile?.fullName ?? partner?.user.name}</p>
            <p className="text-sm text-muted">
              Room {room.roomCode} · connected since {new Date(room.connectedAt).toLocaleDateString("en-GB")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const [incoming, sent] = await Promise.all([incomingInvitations(user.id), sentInvitations(user.id)]);
  const senders = await Promise.all(incoming.map(async (invitation) => getUserById(invitation.fromUserId)));
  const invitePreview = params.invite ? await invitationByToken(params.invite) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Partner"
        title="Connect your other half"
        description="Matching happens through verified email addresses, and only when you both agree. Nothing is shared before that."
        actions={<Badge variant="lavender"><ShieldCheck className="size-3" /> Both must consent</Badge>}
      />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <ConnectPartnerClient
          incoming={incoming.map((invitation, index) => ({
            id: invitation._id,
            message: invitation.message ?? null,
            createdAt: invitation.createdAt.toISOString(),
            fromName: senders[index]?.name ?? "Someone",
            fromEmail: senders[index]?.email ?? "",
            fromImage: senders[index]?.image ?? null,
          }))}
          sent={sent.map((invitation) => ({
            id: invitation._id,
            toEmail: invitation.toEmail,
            createdAt: invitation.createdAt.toISOString(),
            status: invitation.status,
          }))}
          defaultEmail={profile.partnerEmail ?? ""}
          defaultName={profile.partnerFullName ?? ""}
          inviteToken={params.invite ?? null}
          invitePreview={
            invitePreview
              ? {
                  fromName: invitePreview.inviter?.name ?? "Someone",
                  message: invitePreview.invitation.message ?? null,
                  status: invitePreview.invitation.status,
                  invitationId: invitePreview.invitation._id,
                }
              : null
          }
        />

        <div className="space-y-4">
          <div className="surface-card p-5">
            <Mail className="size-5 text-rose-500" />
            <h3 className="display mt-3 text-base font-semibold text-ink">What happens next</h3>
            <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-muted">
              <li>1. If they already have a verified account, they get a private connection request.</li>
              <li>2. If they don&apos;t, we email them an invitation to join Between Us.</li>
              <li>3. When they accept, a unique room is created for the two of you.</li>
              <li>4. Only then can either of you see shared pages.</li>
            </ol>
          </div>
          <div className="surface-card p-5">
            <HeartHandshake className="size-5 text-lavender-500" />
            <h3 className="display mt-3 text-base font-semibold text-ink">Good to know</h3>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-muted">
              <li>· One active partner per account, one room per couple.</li>
              <li>· You can cancel a pending invitation at any time.</li>
              <li>· Entering an email never reveals whether that person has an account.</li>
              <li>· If a relationship ends, access is revoked immediately — old memories are never carried forward.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
