"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteGroomer,
  upsertGroomerByAdmin,
} from "@/app/actions/groomer";
import type { GroomerDTO } from "@/types";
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
import { EmptyState } from "@/components/shared/empty-state";
import { Scissors } from "lucide-react";

interface FormState {
  name: string;
  email: string;
  phone: string;
  bio: string;
  specialties: string;
  image: string;
}

const EMPTY: FormState = {
  name: "",
  email: "",
  phone: "",
  bio: "",
  specialties: "",
  image: "",
};

export function AdminGroomersClient({ groomers }: { groomers: GroomerDTO[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<GroomerDTO | null>(null);
  const [deleting, setDeleting] = React.useState<GroomerDTO | null>(null);
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [pending, startTransition] = React.useTransition();

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function openEdit(groomer: GroomerDTO) {
    setEditing(groomer);
    setForm({
      name: groomer.name,
      email: groomer.email,
      phone: groomer.phone,
      bio: groomer.bio,
      specialties: groomer.specialties.join(", "),
      image: groomer.image,
    });
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const result = await upsertGroomerByAdmin(editing?.id ?? null, {
        name: form.name,
        email: form.email,
        phone: form.phone,
        bio: form.bio,
        image: form.image,
        specialties: form.specialties
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        active: true,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Groomer updated." : "Groomer added.");
      setOpen(false);
      router.refresh();
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      const result = await deleteGroomer(deleting.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Groomer removed.");
      setDeleting(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={openCreate} size="sm">
          <Plus />
          Add groomer
        </Button>
      </div>

      {groomers.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No groomers yet"
          description="Add a groomer so you can assign grooming visits to them."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groomers.map((groomer) => (
            <div
              key={groomer.id}
              className="rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-foreground">{groomer.name}</p>
                  <p className="text-xs text-muted-foreground">{groomer.email}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit groomer"
                    onClick={() => openEdit(groomer)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete groomer"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleting(groomer)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
              {groomer.specialties.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {groomer.specialties.join(" · ")}
                </p>
              )}
              {groomer.bio && (
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                  {groomer.bio}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit groomer" : "Add groomer"}
            </DialogTitle>
            <DialogDescription>
              The email should match the groomer&apos;s PawCare login.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="gr-name">Name</Label>
                <Input
                  id="gr-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gr-email">Email</Label>
                <Input
                  id="gr-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="gr-phone">Phone</Label>
                <Input
                  id="gr-phone"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gr-specialties">Specialties</Label>
                <Input
                  id="gr-specialties"
                  value={form.specialties}
                  onChange={(event) =>
                    setForm({ ...form, specialties: event.target.value })
                  }
                  placeholder="De-shedding, breed cuts…"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gr-bio">About</Label>
              <Textarea
                id="gr-bio"
                rows={3}
                value={form.bio}
                onChange={(event) => setForm({ ...form, bio: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gr-image">Photo URL</Label>
              <Input
                id="gr-image"
                value={form.image}
                onChange={(event) => setForm({ ...form, image: event.target.value })}
                placeholder="https://…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Save groomer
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
            <DialogTitle>Remove this groomer?</DialogTitle>
            <DialogDescription>
              {deleting?.name} will no longer be available for new assignments.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} disabled={pending}>
              <Trash2 />
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
