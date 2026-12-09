"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createLostFound,
  deleteLostFound,
  setLostFoundStatus,
  updateLostFound,
} from "@/app/actions/lost-found";
import type { LostFoundDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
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

interface FormState {
  status: string;
  petName: string;
  type: string;
  breed: string;
  color: string;
  gender: string;
  lastSeenDate: string;
  location: string;
  city: string;
  state: string;
  description: string;
  image: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
}

const EMPTY: FormState = {
  status: "missing",
  petName: "",
  type: "Dog",
  breed: "",
  color: "",
  gender: "Unknown",
  lastSeenDate: "",
  location: "",
  city: "",
  state: "",
  description: "",
  image: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
};

export function LostFoundClient({
  reports,
  canManage,
}: {
  reports: LostFoundDTO[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LostFoundDTO | null>(null);
  const [deleting, setDeleting] = React.useState<LostFoundDTO | null>(null);
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [filter, setFilter] = React.useState<"all" | "missing" | "found">("all");
  const [pending, startTransition] = React.useTransition();

  const visible = reports.filter(
    (report) =>
      filter === "all" ||
      (report.status === "resolved" ? false : report.status === filter)
  );

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function openEdit(report: LostFoundDTO) {
    setEditing(report);
    setForm({
      status: report.status === "resolved" ? "missing" : report.status,
      petName: report.petName,
      type: report.type,
      breed: report.breed,
      color: report.color,
      gender: report.gender,
      lastSeenDate: report.lastSeenDate,
      location: report.location,
      city: report.city,
      state: report.state,
      description: report.description,
      image: report.image,
      contactName: report.contactName,
      contactPhone: report.contactPhone,
      contactEmail: report.contactEmail,
    });
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const payload = { ...form };
      const result = editing
        ? await updateLostFound(editing.id, payload)
        : await createLostFound(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Report updated." : "Report published.");
      setOpen(false);
      router.refresh();
    });
  }

  function markResolved(report: LostFoundDTO) {
    startTransition(async () => {
      const result = await setLostFoundStatus(report.id, "resolved");
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Marked as resolved.");
      router.refresh();
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      const result = await deleteLostFound(deleting.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Report deleted.");
      setDeleting(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(
            [
              { id: "all", label: "All" },
              { id: "missing", label: "Missing" },
              { id: "found", label: "Found" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "border px-3 py-1.5 text-xs font-bold transition-colors",
                filter === item.id
                  ? "border-burgundy bg-secondary/60 text-burgundy"
                  : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        {canManage && (
          <Button onClick={openCreate} size="sm">
            <Plus />
            Post a report
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No reports here"
          description="If a pet goes missing, post a report so the community can look out."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((report) => (
            <article
              key={report.id}
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="relative h-44 bg-secondary">
                {report.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={report.image}
                    alt={report.petName || report.type}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No photo
                  </span>
                )}
                <span className="absolute left-3 top-3">
                  <Badge
                    variant={
                      report.status === "missing"
                        ? "destructive"
                        : report.status === "found"
                          ? "success"
                          : "secondary"
                    }
                  >
                    {report.status === "missing"
                      ? "Missing"
                      : report.status === "found"
                        ? "Found"
                        : "Resolved"}
                  </Badge>
                </span>
              </div>
              <div className="space-y-2 p-4">
                <p className="text-sm font-bold text-foreground">
                  {report.petName || `${report.type} reported`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {report.breed}
                  {report.color ? ` · ${report.color}` : ""}
                  {report.gender !== "Unknown" ? ` · ${report.gender}` : ""}
                </p>
                <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-burgundy" />
                  {report.location}
                  {report.city ? `, ${report.city}` : ""}
                </p>
                {report.lastSeenDate && (
                  <p className="text-xs text-muted-foreground">
                    Last seen {formatDate(report.lastSeenDate)}
                  </p>
                )}
                {report.description && (
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {report.description}
                  </p>
                )}
                {(report.contactPhone || report.contactEmail) && (
                  <p className="border-t border-border pt-2 text-xs text-muted-foreground">
                    Contact: {report.contactName || "Reporter"}
                    {report.contactPhone ? ` · ${report.contactPhone}` : ""}
                    {report.contactEmail ? ` · ${report.contactEmail}` : ""}
                  </p>
                )}
                {canManage && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {report.status !== "resolved" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => markResolved(report)}
                      >
                        <Check />
                        Mark resolved
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => openEdit(report)}>
                      <Pencil />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleting(report)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit report" : "Post a report"}
            </DialogTitle>
            <DialogDescription>
              Missing or found — share the details that help people recognise
              the pet.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Report type</Label>
                <Select
                  value={form.status}
                  onValueChange={(value) => setForm({ ...form, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="missing">Missing pet</SelectItem>
                    <SelectItem value="found">Found pet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Pet type</Label>
                <Select
                  value={form.type}
                  onValueChange={(value) => setForm({ ...form, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Dog">Dog</SelectItem>
                    <SelectItem value="Cat">Cat</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lf-name">Pet name</Label>
                <Input
                  id="lf-name"
                  value={form.petName}
                  onChange={(event) =>
                    setForm({ ...form, petName: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lf-breed">Breed</Label>
                <Input
                  id="lf-breed"
                  value={form.breed}
                  onChange={(event) =>
                    setForm({ ...form, breed: event.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lf-color">Colour</Label>
                <Input
                  id="lf-color"
                  value={form.color}
                  onChange={(event) =>
                    setForm({ ...form, color: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select
                  value={form.gender}
                  onValueChange={(value) => setForm({ ...form, gender: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lf-location">Location</Label>
              <Input
                id="lf-location"
                value={form.location}
                onChange={(event) =>
                  setForm({ ...form, location: event.target.value })
                }
                placeholder="Street / area where the pet was last seen"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lf-city">City</Label>
                <Input
                  id="lf-city"
                  value={form.city}
                  onChange={(event) =>
                    setForm({ ...form, city: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lf-state">State</Label>
                <Input
                  id="lf-state"
                  value={form.state}
                  onChange={(event) =>
                    setForm({ ...form, state: event.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lf-lastseen">Last seen date</Label>
              <Input
                id="lf-lastseen"
                type="date"
                value={form.lastSeenDate}
                onChange={(event) =>
                  setForm({ ...form, lastSeenDate: event.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lf-description">Description</Label>
              <Textarea
                id="lf-description"
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Distinguishing marks, collar, behaviour, circumstances…"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lf-image">Photo URL</Label>
              <Input
                id="lf-image"
                value={form.image}
                onChange={(event) =>
                  setForm({ ...form, image: event.target.value })
                }
                placeholder="https://…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="lf-contact">Contact name</Label>
                <Input
                  id="lf-contact"
                  value={form.contactName}
                  onChange={(event) =>
                    setForm({ ...form, contactName: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lf-phone">Phone</Label>
                <Input
                  id="lf-phone"
                  value={form.contactPhone}
                  onChange={(event) =>
                    setForm({ ...form, contactPhone: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lf-email">Email</Label>
                <Input
                  id="lf-email"
                  value={form.contactEmail}
                  onChange={(event) =>
                    setForm({ ...form, contactEmail: event.target.value })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {editing ? "Save changes" : "Publish report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this report?</DialogTitle>
            <DialogDescription>
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} disabled={pending}>
              <Trash2 />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
