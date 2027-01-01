"use client";

import { Check, HeartHandshake, Loader2, Mail, Send, UserPlus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  acceptConnectionRequest,
  cancelConnectionRequest,
  rejectConnectionRequest,
  sendConnectionRequest,
} from "@/app/actions/couple";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { timeAgo } from "@/lib/dates";

type IncomingInvitation = {
  id: string;
  message: string | null;
  createdAt: string;
  fromName: string;
  fromEmail: string;
  fromImage: string | null;
};

type SentInvitation = { id: string; toEmail: string; createdAt: string; status: string };

export function ConnectPartnerClient({
  incoming,
  sent,
  defaultEmail,
  defaultName,
  inviteToken,
  invitePreview,
}: {
  incoming: IncomingInvitation[];
  sent: SentInvitation[];
  defaultEmail: string;
  defaultName: string;
  inviteToken: string | null;
  invitePreview: { fromName: string; message: string | null; status: string; invitationId: string } | null;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [name, setName] = useState(defaultName);
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const send = () => {
    setFeedback(null);
    startTransition(async () => {
      const result = await sendConnectionRequest({
        partnerEmail: email,
        partnerName: name || undefined,
        message: message || undefined,
      });
      if (!result.ok) {
        setFeedback(result.error);
        toast.error(result.error);
        return;
      }
      toast.success("Request sent");
      setFeedback(result.message ?? "Request sent.");
      setMessage("");
    });
  };

  const accept = (invitationId: string) => {
    startTransition(async () => {
      const result = await acceptConnectionRequest({ invitationId });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Connected");
    });
  };

  return (
    <div className="space-y-5">
      {inviteToken && invitePreview && invitePreview.status === "pending" && (
        <div className="surface-card border-rose-200/70 bg-rose-50/60 p-5 dark:border-rose-300/20 dark:bg-rose-300/5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-white/70 text-deeprose dark:bg-white/10 dark:text-rose-200">
              <HeartHandshake className="size-5" />
            </span>
            <div className="flex-1">
              <p className="display text-base font-semibold text-ink">{invitePreview.fromName} invited you</p>
              {invitePreview.message && <p className="mt-1 text-[13px] italic text-muted">“{invitePreview.message}”</p>}
              <p className="mt-2 text-[12.5px] text-muted">
                Accepting creates a private room for the two of you. You can leave at any time.
              </p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => accept(invitePreview.invitationId)} disabled={pending}>
                  {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Accept
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await rejectConnectionRequest({ invitationId: invitePreview.invitationId });
                      if (!result.ok) toast.error(result.error);
                      else toast.success("Request declined");
                    })
                  }
                >
                  Decline
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="surface-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <UserPlus className="size-5 text-rose-500" />
          <h2 className="display text-lg font-semibold text-ink">Invite your partner</h2>
        </div>
        <p className="mt-1 text-[13px] text-muted">
          We only use this address to send one invitation or connection request. It is never shown to anyone else.
        </p>
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="partner-email">Their email</Label>
              <Input
                id="partner-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="partner@example.com"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="partner-name">Their name (optional)</Label>
              <Input
                id="partner-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Riya"
                autoComplete="off"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="partner-message">Add a note (optional)</Label>
            <Textarea
              id="partner-message"
              rows={2}
              maxLength={300}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="I made us a little place. Come write with me?"
            />
          </div>
          <Button onClick={send} disabled={pending || !email.trim()}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Send request
          </Button>
          {feedback && (
            <p className="rounded-2xl bg-[var(--elevated)] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-muted">
              {feedback}
            </p>
          )}
        </div>
      </div>

      {incoming.length > 0 && (
        <div className="surface-card p-5 sm:p-6">
          <h2 className="display text-lg font-semibold text-ink">Waiting for your answer</h2>
          <ul className="mt-4 space-y-3">
            {incoming.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/70 p-4 sm:flex-row sm:items-center"
              >
                <UserAvatar name={invitation.fromName} src={invitation.fromImage} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{invitation.fromName}</p>
                  <p className="truncate text-[12px] text-muted">
                    {invitation.fromEmail} · {timeAgo(invitation.createdAt)}
                  </p>
                  {invitation.message && (
                    <p className="mt-1 text-[12.5px] italic text-muted">“{invitation.message}”</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => accept(invitation.id)} disabled={pending}>
                    <Check className="size-4" /> Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await rejectConnectionRequest({ invitationId: invitation.id });
                        if (!result.ok) toast.error(result.error);
                        else toast.success("Request declined");
                      })
                    }
                  >
                    <X className="size-4" /> Decline
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sent.length > 0 && (
        <div className="surface-card p-5 sm:p-6">
          <h2 className="display text-lg font-semibold text-ink">Your pending invitations</h2>
          <ul className="mt-4 space-y-2">
            {sent.map((invitation) => (
              <li
                key={invitation.id}
                className="flex items-center gap-3 rounded-2xl border border-[var(--line)] px-4 py-3"
              >
                <Mail className="size-4 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{invitation.toEmail}</p>
                  <p className="text-[11.5px] text-muted">Sent {timeAgo(invitation.createdAt)}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await cancelConnectionRequest({ invitationId: invitation.id });
                      if (!result.ok) toast.error(result.error);
                      else toast.success("Invitation cancelled");
                    })
                  }
                >
                  Cancel
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
