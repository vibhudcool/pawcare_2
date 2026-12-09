"use client";

import * as React from "react";
import { CalendarDays, Clapperboard, MapPin } from "lucide-react";
import type { DoctorSlotGroup } from "@/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function SlotPicker({
  groups,
  selectedSlotId,
  onSelect,
}: {
  groups: DoctorSlotGroup[];
  selectedSlotId: string;
  onSelect: (slotId: string) => void;
}) {
  const [openDate, setOpenDate] = React.useState<string | null>(
    groups[0]?.date ?? null
  );

  if (groups.length === 0) {
    return (
      <p className="rounded-xl bg-secondary/60 px-4 py-5 text-center text-sm text-muted-foreground">
        This doctor has no free slots at the moment — please check back later or
        pick another veterinarian.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {groups.map((group) => (
          <button
            key={group.date}
            type="button"
            onClick={() => setOpenDate(group.date)}
            className={cn(
              "flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-bold transition-colors",
              openDate === group.date
                ? "border-primary bg-primary/25 text-burgundy"
                : "border-border bg-card text-muted-foreground hover:border-primary/50"
            )}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDate(group.date)}
          </button>
        ))}
      </div>

      {groups
        .filter((group) => group.date === openDate)
        .map((group) => (
          <div
            key={group.date}
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
          >
            {group.slots.map((slot) => {
              const selected = selectedSlotId === slot.id;
              const isVideo = slot.mode === "video";
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => onSelect(slot.id)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all",
                    selected
                      ? "border-primary bg-primary/25 text-burgundy ring-2 ring-primary/25"
                      : "border-border bg-card text-foreground hover:border-primary/50"
                  )}
                >
                  <span className="font-bold">{slot.time}</span>
                  <span
                    className={cn(
                      "flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      isVideo
                        ? "bg-burgundy/15 text-burgundy"
                        : "bg-primary/25 text-burgundy"
                    )}
                  >
                    {isVideo ? (
                      <Clapperboard className="h-3 w-3" />
                    ) : (
                      <MapPin className="h-3 w-3" />
                    )}
                    {isVideo ? "Video" : "In clinic"}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
    </div>
  );
}
