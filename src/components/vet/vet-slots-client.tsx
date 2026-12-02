"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Clapperboard, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createSlot, deleteSlot } from "@/app/actions/slots";
import type { SlotDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TIMES = ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function VetSlotsClient({ slots }: { slots: SlotDTO[] }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [deleting, setDeleting] = React.useState<SlotDTO | null>(null);

  const [date, setDate] = React.useState(today());
  const [time, setTime] = React.useState("");
  const [mode, setMode] = React.useState<"video" | "in_clinic">("video");

  const grouped = React.useMemo(() => {
    const map = new Map<string, SlotDTO[]>();
    for (const slot of slots) {
      const list = map.get(slot.date) ?? [];
      list.push(slot);
      map.set(slot.date, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);

  function addSlot() {
    if (!time) {
      toast.error("Please choose a time for the slot.");
      return;
    }
    startTransition(async () => {
      const result = await createSlot({ date, time, mode });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Slot added — pet parents can now book it.");
      setTime("");
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleting) return;
    const slot = deleting;
    startTransition(async () => {
      const result = await deleteSlot(slot.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Slot removed.");
      setDeleting(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Free slots"
        description="Add the times pet parents can book you, and choose whether each one is a video call or an in-clinic visit."
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <p className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <CalendarPlus className="h-4 w-4 text-primary" />
            Add a slot
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="slot-date">Date</Label>
              <Input
                id="slot-date"
                type="date"
                min={today()}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Time</Label>
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a time" />
                </SelectTrigger>
                <SelectContent>
                  {TIMES.map((slotTime) => (
                    <SelectItem key={slotTime} value={slotTime}>
                      {slotTime}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Mode</Label>
              <Select
                value={mode}
                onValueChange={(value) => setMode(value as "video" | "in_clinic")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Video call</SelectItem>
                  <SelectItem value="in_clinic">In clinic</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={addSlot} disabled={pending}>
            {pending ? "Adding…" : "Add slot"}
          </Button>
        </CardContent>
      </Card>

      {grouped.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="No slots yet"
          description="Add your first free slot so pet parents can book a consultation with you."
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(([slotDate, daySlots]) => (
            <Card key={slotDate}>
              <CardContent className="p-5">
                <p className="mb-3 font-display text-sm font-bold text-foreground">
                  {formatDate(slotDate)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {daySlots.map((slot) => (
                    <span
                      key={slot.id}
                      className={cn(
                        "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                        slot.isBooked
                          ? "border-border bg-secondary/60 text-muted-foreground"
                          : "border-primary/30 bg-primary/5 text-foreground"
                      )}
                    >
                      <span className="font-bold">{slot.time}</span>
                      <span
                        className={cn(
                          "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase",
                          slot.mode === "video"
                            ? "bg-accent/15 text-accent"
                            : "bg-primary/10 text-primary"
                        )}
                      >
                        {slot.mode === "video" ? (
                          <Clapperboard className="h-3 w-3" />
                        ) : (
                          <MapPin className="h-3 w-3" />
                        )}
                        {slot.mode === "video" ? "Video" : "In clinic"}
                      </span>
                      {slot.isBooked ? (
                        <span className="text-[10px] font-bold">Booked</span>
                      ) : (
                        <button
                          type="button"
                          aria-label="Delete slot"
                          onClick={() => setDeleting(slot)}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this slot?</DialogTitle>
            <DialogDescription>
              {deleting?.date} at {deleting?.time} will no longer be bookable.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={pending}>
              <Trash2 />
              {pending ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
