"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlarmClock,
  Check,
  Pencil,
  Plus,
  Syringe,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { deleteVaccination } from "@/app/actions/vaccinations";
import {
  createReminder,
  deleteReminder,
  setReminderStatus,
  updateReminder,
} from "@/app/actions/reminders";
import type { ReminderDTO, VaccinationDTO } from "@/types";
import { dueInfo, formatDate } from "@/lib/format";
import { todayString } from "@/lib/serialize";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import { VaccinationFormDialog } from "./vaccination-form-dialog";

const CATEGORY_LABELS: Record<string, string> = {
  vaccination: "Vaccination",
  deworming: "Deworming",
  medication: "Medication",
  checkup: "Health checkup",
};

function VaccinationCard({
  vaccination,
  overdue,
  onEdit,
  onDelete,
}: {
  vaccination: VaccinationDTO;
  overdue: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const due = dueInfo(vaccination.nextDueDate, todayString());

  return (
    <Card
      className={cn(
        "p-4",
        overdue && "border-destructive/30 bg-destructive/[0.03]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              overdue
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/25 text-burgundy"
            )}
          >
            <Syringe className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">
              {vaccination.vaccineName}
            </p>
            <p className="text-xs text-muted-foreground">
              {vaccination.petName ?? "Pet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Given {formatDate(vaccination.vaccinationDate)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Edit record">
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label="Delete record"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Next due {formatDate(vaccination.nextDueDate)}
        </p>
        <Badge
          variant={
            due.tone === "overdue"
              ? "destructive"
              : due.tone === "soon"
                ? "warning"
                : "secondary"
          }
        >
          {due.label}
        </Badge>
      </div>
    </Card>
  );
}

function ReminderCard({
  reminder,
  overdue,
  onEdit,
  onDelete,
  onToggle,
}: {
  reminder: ReminderDTO;
  overdue: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const done = reminder.status === "completed";
  const due = dueInfo(reminder.dueDate, todayString());

  return (
    <Card
      className={cn(
        "flex items-start justify-between gap-3 p-4",
        overdue && !done && "border-destructive/30 bg-destructive/[0.03]",
        done && "opacity-70"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-label={done ? "Mark as pending" : "Mark as completed"}
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border transition-colors",
            done
              ? "border-burgundy bg-burgundy text-burgundy-foreground"
              : "border-border bg-card hover:border-burgundy"
          )}
        >
          {done && <Check className="h-4 w-4" />}
        </button>
        <div>
          <p
            className={cn(
              "text-sm font-bold text-foreground",
              done && "line-through"
            )}
          >
            {reminder.title}
          </p>
          <p className="text-xs text-muted-foreground">
            {reminder.petName ?? "Pet"} ·{" "}
            {CATEGORY_LABELS[reminder.category] ?? reminder.category}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Due {formatDate(reminder.dueDate)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Badge
          variant={
            done
              ? "success"
              : due.tone === "overdue"
                ? "destructive"
                : due.tone === "soon"
                  ? "warning"
                  : "secondary"
          }
        >
          {done ? "Done" : due.label}
        </Badge>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Edit reminder">
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Delete reminder"
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 />
        </Button>
      </div>
    </Card>
  );
}

interface ReminderFormState {
  petId: string;
  category: string;
  title: string;
  notes: string;
  dueDate: string;
}

const EMPTY_REMINDER: ReminderFormState = {
  petId: "",
  category: "deworming",
  title: "",
  notes: "",
  dueDate: "",
};

export function RemindersClient({
  overdue,
  upcoming,
  reminders,
  pets,
}: {
  overdue: VaccinationDTO[];
  upcoming: VaccinationDTO[];
  reminders: ReminderDTO[];
  pets: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"vaccinations" | "reminders">(
    "vaccinations"
  );
  const [overdueItems, setUpcomingItems] = React.useState(overdue);
  const [items, setItems] = React.useState(upcoming);
  const [reminderItems, setReminderItems] = React.useState(reminders);
  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<VaccinationDTO | null>(null);
  const [deleting, setDeleting] = React.useState<VaccinationDTO | null>(null);
  const [reminderOpen, setReminderOpen] = React.useState(false);
  const [editingReminder, setEditingReminder] = React.useState<ReminderDTO | null>(
    null
  );
  const [deletingReminder, setDeletingReminder] = React.useState<ReminderDTO | null>(
    null
  );
  const [reminderForm, setReminderForm] =
    React.useState<ReminderFormState>(EMPTY_REMINDER);
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => setUpcomingItems(overdue), [overdue]);
  React.useEffect(() => setItems(upcoming), [upcoming]);
  React.useEffect(() => setReminderItems(reminders), [reminders]);

  const today = todayString();
  const pendingReminders = reminderItems.filter(
    (item) => item.status === "pending"
  );
  const overdueReminders = pendingReminders.filter(
    (item) => item.dueDate < today
  );
  const upcomingReminders = pendingReminders.filter(
    (item) => item.dueDate >= today
  );
  const doneReminders = reminderItems.filter(
    (item) => item.status === "completed"
  );

  function handleDelete() {
    if (!deleting) return;
    const record = deleting;
    setUpcomingItems((prev) => prev.filter((item) => item.id !== record.id));
    setItems((prev) => prev.filter((item) => item.id !== record.id));
    startTransition(async () => {
      const result = await deleteVaccination(record.id);
      if (!result.success) {
        setUpcomingItems(overdue);
        setItems(upcoming);
        toast.error(result.error);
        return;
      }
      toast.success("Vaccination record deleted.");
      setDeleting(null);
      router.refresh();
    });
  }

  function saveReminder() {
    startTransition(async () => {
      const payload = {
        petId: reminderForm.petId,
        category: reminderForm.category,
        title: reminderForm.title,
        notes: reminderForm.notes,
        dueDate: reminderForm.dueDate,
      };
      const result = editingReminder
        ? await updateReminder(editingReminder.id, payload)
        : await createReminder(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editingReminder ? "Reminder updated." : "Reminder added.");
      setReminderOpen(false);
      setEditingReminder(null);
      router.refresh();
    });
  }

  function toggleReminder(reminder: ReminderDTO) {
    startTransition(async () => {
      const status = reminder.status === "completed" ? "pending" : "completed";
      const result = await setReminderStatus(reminder.id, status);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(status === "completed" ? "Marked as done." : "Reopened.");
      router.refresh();
    });
  }

  function deleteReminderAction() {
    if (!deletingReminder) return;
    const record = deletingReminder;
    setReminderItems((prev) => prev.filter((item) => item.id !== record.id));
    startTransition(async () => {
      const result = await deleteReminder(record.id);
      if (!result.success) {
        setReminderItems(reminders);
        toast.error(result.error);
        return;
      }
      toast.success("Reminder deleted.");
      setDeletingReminder(null);
      router.refresh();
    });
  }

  const total = overdueItems.length + items.length;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Reminders"
        description="Vaccinations, deworming, medication and check-ups — all in one list."
      >
        {tab === "vaccinations" ? (
          <Button onClick={() => setAddOpen(true)}>
            <Plus />
            Add vaccination
          </Button>
        ) : (
          <Button
            onClick={() => {
              setEditingReminder(null);
              setReminderForm({ ...EMPTY_REMINDER, petId: pets[0]?.id ?? "" });
              setReminderOpen(true);
            }}
          >
            <Plus />
            Add reminder
          </Button>
        )}
      </PageHeader>

      <div className="flex gap-2 border-b border-border">
        {(
          [
            { id: "vaccinations", label: "Vaccinations" },
            { id: "reminders", label: "Health reminders" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-xs font-bold uppercase tracking-[0.1em] transition-colors",
              tab === item.id
                ? "border-burgundy text-burgundy"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "vaccinations" ? (
        total === 0 ? (
          <EmptyState
            icon={Syringe}
            title="No vaccinations logged"
            description="Add a vaccine and we'll count down to the next dose."
            action={
              <Button onClick={() => setAddOpen(true)}>
                <Plus />
                Add your first record
              </Button>
            }
          />
        ) : (
          <>
            {overdueItems.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-destructive">
                  Overdue ({overdueItems.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {overdueItems.map((v) => (
                    <VaccinationCard
                      key={v.id}
                      vaccination={v}
                      overdue
                      onEdit={() => setEditing(v)}
                      onDelete={() => setDeleting(v)}
                    />
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Upcoming ({items.length})
              </h2>
              {items.length === 0 ? (
                <p className="rounded-xl bg-secondary/60 px-4 py-5 text-center text-sm text-muted-foreground">
                  Nothing due soon — you&apos;re all caught up!
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {items.map((v) => (
                    <VaccinationCard
                      key={v.id}
                      vaccination={v}
                      overdue={false}
                      onEdit={() => setEditing(v)}
                      onDelete={() => setDeleting(v)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )
      ) : reminderItems.length === 0 ? (
        <EmptyState
          icon={AlarmClock}
          title="Nothing to remember yet"
          description="Add deworming, medication and check-up reminders, then tick them off."
          action={
            <Button
              onClick={() => {
                setEditingReminder(null);
                setReminderForm({ ...EMPTY_REMINDER, petId: pets[0]?.id ?? "" });
                setReminderOpen(true);
              }}
            >
              <Plus />
              Add your first reminder
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {overdueReminders.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-destructive">
                Overdue ({overdueReminders.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {overdueReminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.id}
                    reminder={reminder}
                    overdue
                    onEdit={() => {
                      setEditingReminder(reminder);
                      setReminderForm({
                        petId: reminder.petId,
                        category: reminder.category,
                        title: reminder.title,
                        notes: reminder.notes,
                        dueDate: reminder.dueDate,
                      });
                      setReminderOpen(true);
                    }}
                    onDelete={() => setDeletingReminder(reminder)}
                    onToggle={() => toggleReminder(reminder)}
                  />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Upcoming ({upcomingReminders.length})
            </h2>
            {upcomingReminders.length === 0 ? (
              <p className="rounded-xl bg-secondary/60 px-4 py-5 text-center text-sm text-muted-foreground">
                Nothing due soon.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {upcomingReminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.id}
                    reminder={reminder}
                    overdue={false}
                    onEdit={() => {
                      setEditingReminder(reminder);
                      setReminderForm({
                        petId: reminder.petId,
                        category: reminder.category,
                        title: reminder.title,
                        notes: reminder.notes,
                        dueDate: reminder.dueDate,
                      });
                      setReminderOpen(true);
                    }}
                    onDelete={() => setDeletingReminder(reminder)}
                    onToggle={() => toggleReminder(reminder)}
                  />
                ))}
              </div>
            )}
          </section>

          {doneReminders.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Completed ({doneReminders.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {doneReminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.id}
                    reminder={reminder}
                    overdue={false}
                    onEdit={() => {
                      setEditingReminder(reminder);
                      setReminderForm({
                        petId: reminder.petId,
                        category: reminder.category,
                        title: reminder.title,
                        notes: reminder.notes,
                        dueDate: reminder.dueDate,
                      });
                      setReminderOpen(true);
                    }}
                    onDelete={() => setDeletingReminder(reminder)}
                    onToggle={() => toggleReminder(reminder)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <VaccinationFormDialog open={addOpen} onOpenChange={setAddOpen} pets={pets} />
      <VaccinationFormDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        vaccination={editing}
        pets={pets}
      />

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this record?</DialogTitle>
            <DialogDescription>
              {deleting?.vaccineName} for {deleting?.petName} will be permanently
              removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={pending}>
              <Trash2 />
              {pending ? "Deleting…" : "Delete record"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={reminderOpen}
        onOpenChange={(open) => {
          setReminderOpen(open);
          if (!open) setEditingReminder(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingReminder ? "Edit reminder" : "Add reminder"}
            </DialogTitle>
            <DialogDescription>
              Schedule deworming, medication or a check-up.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pet</Label>
              <Select
                value={pets[0]?.id ?? ""}
                onValueChange={() => undefined}
              >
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
              {pets.length > 1 && (
                <p className="text-xs text-muted-foreground">
                  Open a pet&apos;s profile to add a reminder for that pet.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={reminderForm.category}
                onValueChange={(value) =>
                  setReminderForm({ ...reminderForm, category: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-title">Title</Label>
              <Input
                id="r-title"
                value={reminderForm.title}
                onChange={(event) =>
                  setReminderForm({ ...reminderForm, title: event.target.value })
                }
                placeholder="e.g. Deworming tablet"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-due">Due date</Label>
              <Input
                id="r-due"
                type="date"
                value={reminderForm.dueDate}
                onChange={(event) =>
                  setReminderForm({ ...reminderForm, dueDate: event.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-notes">Notes (optional)</Label>
              <Input
                id="r-notes"
                value={reminderForm.notes}
                onChange={(event) =>
                  setReminderForm({ ...reminderForm, notes: event.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReminderOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveReminder} disabled={pending}>
              {pending ? "Saving…" : "Save reminder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deletingReminder !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingReminder(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this reminder?</DialogTitle>
            <DialogDescription>
              {deletingReminder?.title} will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingReminder(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={deleteReminderAction}
              disabled={pending}
            >
              <Trash2 />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
