"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Loader2,
  Pencil,
  Plus,
  Stethoscope,
  Syringe,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createHealthRecord,
  deleteHealthRecord,
  updateHealthRecord,
} from "@/app/actions/health-records";
import type { HealthRecordDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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

const HEALTH_RECORD_TYPES = [
  "vaccination",
  "medical",
  "allergy",
  "condition",
  "medication",
  "visit",
  "prescription",
  "report",
] as const;

export const RECORD_TYPE_LABELS: Record<string, string> = {
  vaccination: "Vaccination",
  medical: "Medical history",
  allergy: "Allergy",
  condition: "Health condition",
  medication: "Medication",
  visit: "Vet visit",
  prescription: "Prescription",
  report: "Report",
};

const TYPE_ICONS: Record<string, typeof Syringe> = {
  vaccination: Syringe,
  prescription: FileText,
  report: FileText,
  visit: Stethoscope,
};

interface FormState {
  type: string;
  title: string;
  description: string;
  recordDate: string;
  nextDueDate: string;
  attachmentName: string;
  attachmentUrl: string;
}

const EMPTY_FORM: FormState = {
  type: "medical",
  title: "",
  description: "",
  recordDate: "",
  nextDueDate: "",
  attachmentName: "",
  attachmentUrl: "",
};

export function HealthRecordsClient({
  petId,
  petName,
  records,
  canEdit,
}: {
  petId: string;
  petName: string;
  records: HealthRecordDTO[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<HealthRecordDTO | null>(null);
  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const [pending, startTransition] = React.useTransition();
  const [filter, setFilter] = React.useState("all");

  const filtered =
    filter === "all" ? records : records.filter((item) => item.type === filter);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  }

  function openEdit(record: HealthRecordDTO) {
    setEditing(record);
    setForm({
      type: record.type,
      title: record.title,
      description: record.description,
      recordDate: record.recordDate,
      nextDueDate: record.nextDueDate,
      attachmentName: "",
      attachmentUrl: "",
    });
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const attachments = [
        ...(editing?.attachments ?? []),
        ...(form.attachmentUrl
          ? [{ name: form.attachmentName || "Attachment", url: form.attachmentUrl }]
          : []),
      ];
      const payload = {
        petId,
        type: form.type,
        title: form.title,
        description: form.description,
        recordDate: form.recordDate,
        nextDueDate: form.nextDueDate,
        attachments,
      };
      const result = editing
        ? await updateHealthRecord(editing.id, payload)
        : await createHealthRecord(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Record updated." : "Record added.");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteHealthRecord(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Record deleted.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["all", ...HEALTH_RECORD_TYPES].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              className={
                filter === type
                  ? "border-burgundy bg-secondary/60 px-3 py-1.5 text-xs font-bold text-burgundy"
                  : "border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
              }
            >
              {type === "all" ? "All" : RECORD_TYPE_LABELS[type] ?? type}
            </button>
          ))}
        </div>
        {canEdit && (
          <Button onClick={openCreate} size="sm">
            <Plus />
            Add record
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="The file is empty"
          description={`Records you or ${petName}'s vet add will appear here, newest first.`}
        />
      ) : (
        <ol className="relative space-y-4 border-l border-border pl-6">
          {filtered.map((record) => {
            const Icon = TYPE_ICONS[record.type] ?? FileText;
            return (
              <li key={record.id} className="relative">
                <span className="absolute -left-[31px] top-3 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-card">
                  <Icon className="h-3 w-3 text-burgundy" />
                </span>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {record.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {RECORD_TYPE_LABELS[record.type] ?? record.type} ·{" "}
                        {formatDate(record.recordDate)}
                        {record.nextDueDate
                          ? ` · next: ${formatDate(record.nextDueDate)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {canEdit && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Edit record"
                            onClick={() => openEdit(record)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Delete record"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => remove(record.id)}
                          >
                            <Trash2 />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {record.description && (
                    <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                      {record.description}
                    </p>
                  )}
                  {record.attachments.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {record.attachments.map((file) => (
                        <a
                          key={file.url}
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 text-xs font-semibold text-burgundy hover:bg-secondary"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {file.name}
                        </a>
                      ))}
                    </div>
                  )}
                  <p className="mt-3 text-[11px] text-muted-foreground">
                    Added by {record.createdByName || "PawCare"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit health record" : "Add health record"}
            </DialogTitle>
            <DialogDescription>
              Keep {petName}&apos;s health file up to date.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Record type</Label>
              <Select
                value={form.type}
                onValueChange={(value) => setForm({ ...form, type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HEALTH_RECORD_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {RECORD_TYPE_LABELS[type] ?? type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hr-title">Title</Label>
              <Input
                id="hr-title"
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                placeholder="e.g. Rabies booster, or Dr. Sharma visit"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="hr-date">Date</Label>
                <Input
                  id="hr-date"
                  type="date"
                  value={form.recordDate}
                  onChange={(event) =>
                    setForm({ ...form, recordDate: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hr-due">Next due date (optional)</Label>
                <Input
                  id="hr-due"
                  type="date"
                  value={form.nextDueDate}
                  onChange={(event) =>
                    setForm({ ...form, nextDueDate: event.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hr-description">Notes</Label>
              <Textarea
                id="hr-description"
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Dosage, diagnosis, behaviour, follow-up instructions…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="hr-att-name">Report name (optional)</Label>
                <Input
                  id="hr-att-name"
                  value={form.attachmentName}
                  onChange={(event) =>
                    setForm({ ...form, attachmentName: event.target.value })
                  }
                  placeholder="Blood report"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hr-att-url">Report link (optional)</Label>
                <Input
                  id="hr-att-url"
                  value={form.attachmentUrl}
                  onChange={(event) =>
                    setForm({ ...form, attachmentUrl: event.target.value })
                  }
                  placeholder="https://…"
                />
              </div>
            </div>
            {editing && editing.attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {editing.attachments.map((file) => (
                  <Badge key={file.url} variant="outline">
                    {file.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {editing ? "Save changes" : "Add record"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
