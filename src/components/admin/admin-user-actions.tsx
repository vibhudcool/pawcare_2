"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteUser } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";

export function AdminUserActions({
  userId,
  isSelf,
}: {
  userId: string;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  if (isSelf) return null;

  function remove() {
    if (!window.confirm("Delete this account and all of its pets and records?")) {
      return;
    }
    startTransition(async () => {
      const result = await deleteUser(userId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Account deleted.");
      router.refresh();
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Delete user"
      className="text-muted-foreground hover:text-destructive"
      onClick={remove}
      disabled={pending}
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
    </Button>
  );
}
