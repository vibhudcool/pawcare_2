"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { removeVoiceMemory } from "@/app/actions/voice";

export function VoiceDelete({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Delete recording"
      onClick={() =>
        startTransition(async () => {
          const result = await removeVoiceMemory({ id });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Recording deleted");
          router.refresh();
        })
      }
      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-red-50 hover:text-red-600"
    >
      <Trash2 className="size-3.5" />
    </button>
  );
}
