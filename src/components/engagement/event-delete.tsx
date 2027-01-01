"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { removeSpecialEvent } from "@/app/actions/engagement";

export function EventDelete({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Delete this date"
      onClick={() =>
        startTransition(async () => {
          const result = await removeSpecialEvent(eventId);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Date removed");
          router.refresh();
        })
      }
      className="rounded-lg p-1 text-muted transition-colors hover:bg-red-50 hover:text-red-600"
    >
      <Trash2 className="size-3.5" />
    </button>
  );
}
