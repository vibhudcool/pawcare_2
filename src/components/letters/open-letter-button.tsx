"use client";

import { Loader2, MailOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { openSealedLetter } from "@/app/actions/letters";
import { Button } from "@/components/ui/button";

export function OpenLetterButton({ letterId, label = "Open this letter" }: { letterId: string; label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await openSealedLetter({ letterId });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          router.refresh();
        })
      }
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <MailOpen className="size-4" />} {label}
    </Button>
  );
}
