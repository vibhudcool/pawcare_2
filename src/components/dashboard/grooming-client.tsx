"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Loader2,
  Pencil,
  Plus,
  Scissors,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteGroomingRecord,
  rateGroomingRecord,
  upsertGroomingRecord,
} from "@/app/actions/grooming";
import type { GroomingRecordDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { EmptyState } from "@/components/shared/empty-state";

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => (
        <button
          key={index}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(index + 1)}
          aria-label={`Rate ${index + 1}`}
          className={onChange ? "cursor-pointer" : "cursor-default"}
        >
          <Star
            className={
              index < value
                ? "h-4 w-4 fill-amber-400 text-amber-400"
                : "h-4 w-4 text-muted-foreground"
            }
          />
        </button>
      ))}
    </span>
  );
}

export function GroomingClient({
  records,
  pets,
  canEdit,
  isOwner,
}: {
  records: GroomingRecordDTO[];
  pets: { id: string; name: string }[];
  canEdit: boolean;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<GroomingRecordDTO | null>(null);
  const [petId, setPetId] = React.useState("");
  const [serviceName, setServiceName] = React.useState("");
  const [serviceDate, setServiceDate] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [beforeImage, setBeforeImage] = React.useState("");
  const [afterImage, setAfterImage] = React.useState("");
  const [pending, startTransition] = React.useTransition();

  function openCreate() {
    setEditing(null);
    setPetId(pets[0]?.id ?? "");
    setServiceName("");
    setServiceDate("");
    setNotes("");
    setBeforeImage("");
    setAfterImage("");
    setOpen(true);
  }

  function openEdit(record: GroomingRecordDTO) {
    setEditing(record);
    setPetId(record.petId);
    setServiceName(record.serviceName);
    setServiceDate(record.serviceDate);
    setNotes(record.notes);
    setBeforeImage(record.beforeImage);
    setAfterImage(record.afterImage);
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const result = await upsertGroomingRecord(editing?.id ?? null, {
        petId,
        serviceName,
        serviceDate,
        notes,
        beforeImage,
        afterImage,
        appointmentId: editing?.appointmentId ?? "",
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Record updated." : "Grooming record added.");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteGroomingRecord(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Record deleted.");
      router.refresh();
    });
  }

  function rate(record: GroomingRecordDTO, rating: number) {
    startTransition(async () => {
      const result = await rateGroomingRecord(record.id, rating, record.review);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Thanks for your review!");
      router.refresh();
    });
  }

  if (records.length === 0) {
    return (
      <EmptyState
        icon={Scissors}
        title="No grooming visits yet"
        description="Finished visits, before / after photos and notes will show up here."
        action={
          canEdit ? (
            <Button onClick={openCreate}>
              <Plus />
              Add grooming record
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex justify-end">
          <Button onClick={openCreate} size="sm">
            <Plus />
            Add grooming record
          </Button>
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {records.map((record) => (
          <div
            key={record.id}
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            {(record.beforeImage || record.afterImage) && (
              <div className="grid grid-cols-2 gap-px bg-border">
                <div className="relative h-44 bg-secondary">
                  {record.beforeImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={record.beforeImage}
                      alt={`Before ${record.serviceName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-muted-foreground">
                      No before photo
                    </span>
                  )}
                  <span className="absolute left-2 top-2 rounded-sm bg-burgundy px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-burgundy-foreground">
                    Before
                  </span>
                </div>
                <div className="relative h-44 bg-secondary">
                  {record.afterImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={record.afterImage}
                      alt={`After ${record.serviceName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-muted-foreground">
                      No after photo
                    </span>
                  )}
                  <span className="absolute left-2 top-2 rounded-sm bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-burgundy">
                    After
                  </span>
                </div>
              </div>
            )}
            <div className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {record.serviceName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {record.petName ?? "Pet"} · {formatDate(record.serviceDate)}
                    {record.groomerName ? ` · ${record.groomerName}` : ""}
                  </p>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Edit grooming record"
                      onClick={() => openEdit(record)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete grooming record"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => remove(record.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </div>
              {record.notes && (
                <p className="text-sm text-muted-foreground">{record.notes}</p>
              )}
              {isOwner && (
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Your review
                    </p>
                    <Stars value={record.rating} onChange={(v) => rate(record, v)} />
                  </div>
                  {record.review && (
                    <p className="max-w-[60%] text-right text-xs text-muted-foreground">
                      {record.review}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit grooming record" : "Add grooming record"}
            </DialogTitle>
            <DialogDescription>
              Record the service, add notes and before / after photos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pet</Label>
              <Select value={petId} onValueChange={setPetId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a pet" />
                </SelectTrigger>
                <SelectContent>
                  {pets.map((pet) => (
                    <SelectItem key={pet.id} value={pet.id}>
                      {pet.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="g-service">Service</Label>
              <Input
                id="g-service"
                value={serviceName}
                onChange={(event) => setServiceName(event.target.value)}
                placeholder="e.g. Premium Grooming"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="g-date">Date</Label>
              <Input
                id="g-date"
                type="date"
                value={serviceDate}
                onChange={(event) => setServiceDate(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="g-notes">Groomer notes</Label>
              <Textarea
                id="g-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Behaviour, coat condition, products used…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="g-before">Before photo URL</Label>
                <Input
                  id="g-before"
                  value={beforeImage}
                  onChange={(event) => setBeforeImage(event.target.value)}
                  placeholder="https://…"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="g-after">After photo URL</Label>
                <Input
                  id="g-after"
                  value={afterImage}
                  onChange={(event) => setAfterImage(event.target.value)}
                  placeholder="https://…"
                />
              </div>
            </div>
            {beforeImage || afterImage ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Camera className="h-3.5 w-3.5" />
                Paste a public image link — the owner sees both side by side.
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Save record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
