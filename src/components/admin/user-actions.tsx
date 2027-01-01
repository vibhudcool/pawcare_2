"use client";

import { Loader2, ShieldCheck, ShieldOff, UserCheck, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { applyUserAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Action = "suspend" | "reactivate" | "revoke-sessions" | "promote" | "demote";

export function UserActions({
  userId,
  suspended,
  role,
  compact = false,
}: {
  userId: string;
  suspended: boolean;
  role: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (action: Action) => {
    startTransition(async () => {
      const result = await applyUserAction({ userId, action, reason: reason || undefined });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Updated");
      router.refresh();
    });
  };

  return (
    <div className={compact ? "flex flex-wrap gap-1" : "space-y-3"}>
      {!compact && (
        <div>
          <label className="text-[11px] font-medium text-muted" htmlFor={`reason-${userId}`}>
            Reason (recorded in the audit log)
          </label>
          <Input
            id={`reason-${userId}`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Spam reports, abuse, request from member…"
            className="mt-1 h-9 text-[12.5px]"
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {suspended ? (
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => run("reactivate")}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <UserCheck className="size-4" />} Reactivate
          </Button>
        ) : (
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => run("suspend")}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <UserX className="size-4" />} Suspend
          </Button>
        )}
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => run("revoke-sessions")}>
          Sign out everywhere
        </Button>
        {role === "admin" ? (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run("demote")}>
            <ShieldOff className="size-4" /> Remove admin
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run("promote")}>
            <ShieldCheck className="size-4" /> Make admin
          </Button>
        )}
      </div>
    </div>
  );
}
