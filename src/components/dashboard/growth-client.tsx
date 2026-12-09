"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Ruler, Trash2, Weight } from "lucide-react";
import { toast } from "sonner";
import {
  createMeasurement,
  deleteMeasurement,
  updateMeasurement,
} from "@/app/actions/measurements";
import type { MeasurementDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { LineChart } from "@/components/shared/charts";

export function GrowthClient({
  petId,
  petName,
  measurements,
}: {
  petId: string;
  petName: string;
  measurements: MeasurementDTO[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MeasurementDTO | null>(null);
  const [weight, setWeight] = React.useState("");
  const [height, setHeight] = React.useState("");
  const [measuredDate, setMeasuredDate] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [pending, startTransition] = React.useTransition();

  const sorted = [...measurements].sort((a, b) =>
    a.measuredDate.localeCompare(b.measuredDate)
  );

  const chartPoints = sorted.slice(-8).map((item) => ({
    label: formatDate(item.measuredDate).slice(0, 6),
    value: item.weight,
  }));

  const latest = sorted[sorted.length - 1];
  const first = sorted[0];
  const change =
    latest && first && sorted.length > 1
      ? Math.round((latest.weight - first.weight) * 10) / 10
      : null;

  function openCreate() {
    setEditing(null);
    setWeight("");
    setHeight("");
    setMeasuredDate("");
    setNotes("");
    setOpen(true);
  }

  function openEdit(item: MeasurementDTO) {
    setEditing(item);
    setWeight(String(item.weight));
    setHeight(item.height === null ? "" : String(item.height));
    setMeasuredDate(item.measuredDate);
    setNotes(item.notes);
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const payload = {
        petId,
        weight: Number(weight),
        height: height === "" ? null : Number(height),
        measuredDate,
        notes,
      };
      const result = editing
        ? await updateMeasurement(editing.id, payload)
        : await createMeasurement(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Measurement updated." : "Measurement saved.");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteMeasurement(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Measurement deleted.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3 text-sm">
          <span className="flex items-center gap-2 border border-border px-3 py-1.5">
            <Weight className="h-4 w-4 text-burgundy" />
            <span className="text-muted-foreground">Latest</span>
            <strong>{latest ? `${latest.weight} kg` : "—"}</strong>
          </span>
          <span className="flex items-center gap-2 border border-border px-3 py-1.5">
            <Ruler className="h-4 w-4 text-burgundy" />
            <span className="text-muted-foreground">Height</span>
            <strong>
              {latest?.height !== null && latest ? `${latest.height} cm` : "—"}
            </strong>
          </span>
          {change !== null && (
            <span className="flex items-center gap-2 border border-border px-3 py-1.5">
              <span className="text-muted-foreground">Change</span>
              <strong className={change >= 0 ? "text-burgundy" : "text-destructive"}>
                {change >= 0 ? "+" : ""}
                {change} kg
              </strong>
            </span>
          )}
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus />
          Add measurement
        </Button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={Weight}
          title="No measurements yet"
          description={`Log ${petName}'s weight and height to start the growth chart.`}
        />
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Weight trend (kg)
            </p>
            <LineChart points={chartPoints} />
          </div>

          <div className="space-y-2">
            {[...sorted].reverse().map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {item.weight} kg
                    {item.height !== null ? ` · ${item.height} cm` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(item.measuredDate)}
                    {item.notes ? ` · ${item.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit measurement"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete measurement"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => remove(item.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit measurement" : "Add measurement"}
            </DialogTitle>
            <DialogDescription>
              Track {petName}&apos;s growth over time.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="m-weight">Weight (kg)</Label>
                <Input
                  id="m-weight"
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(event) => setWeight(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="m-height">Height (cm, optional)</Label>
                <Input
                  id="m-height"
                  type="number"
                  step="0.1"
                  value={height}
                  onChange={(event) => setHeight(event.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-date">Date</Label>
              <Input
                id="m-date"
                type="date"
                value={measuredDate}
                onChange={(event) => setMeasuredDate(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-notes">Notes (optional)</Label>
              <Input
                id="m-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
