"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { favoriteDiaryEntry } from "@/app/actions/diary";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  entryId,
  isFavorite,
  withLabel = false,
}: {
  entryId: string;
  isFavorite: boolean;
  withLabel?: boolean;
}) {
  const [value, setValue] = useState(isFavorite);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={value}
      aria-label={value ? "Remove from favourites" : "Add to favourites"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        startTransition(async () => {
          const result = await favoriteDiaryEntry(entryId);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          setValue(Boolean(result.data?.isFavorite));
          toast.success(result.message ?? "Updated");
        });
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full p-1.5 text-muted transition-colors hover:bg-rose-50 hover:text-deeprose dark:hover:bg-white/5",
        value && "text-deeprose dark:text-rose-200",
        pending && "opacity-60",
      )}
    >
      <Heart className={cn("size-4", value && "fill-current")} />
      {withLabel && <span className="text-[12px]">{value ? "Favourite" : "Favourite"}</span>}
    </button>
  );
}
