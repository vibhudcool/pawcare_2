"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Power } from "lucide-react";
import { toast } from "sonner";
import {
  createService,
  setServiceActive,
  updateService,
} from "@/app/actions/services";
import type { ServiceDTO } from "@/types";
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
import { Badge } from "@/components/ui/badge";

interface FormState {
  name: string;
  price: string;
  duration: string;
  description: string;
  image: string;
}

const EMPTY: FormState = {
  name: "",
  price: "",
  duration: "",
  description: "",
  image: "",
};

export function AdminServicesClient({ services }: { services: ServiceDTO[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ServiceDTO | null>(null);
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [pending, startTransition] = React.useTransition();

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function openEdit(service: ServiceDTO) {
    setEditing(service);
    setForm({
      name: service.name,
      price: String(service.price),
      duration: service.duration,
      description: service.description,
      image: service.image,
    });
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const payload = {
        name: form.name,
        price: Number(form.price),
        duration: form.duration,
        description: form.description,
        image: form.image,
      };
      const result = editing
        ? await updateService(editing.id, payload)
        : await createService(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Service updated." : "Service created.");
      setOpen(false);
      router.refresh();
    });
  }

  function toggle(service: ServiceDTO) {
    startTransition(async () => {
      const result = await setServiceActive(service.id, !service.active);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(service.active ? "Service hidden." : "Service visible.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={openCreate} size="sm">
          <Plus />
          Add service
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-left text-xs uppercase tracking-[0.1em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {services.map((service) => (
              <tr key={service.id}>
                <td className="px-4 py-3 font-semibold text-foreground">
                  {service.name}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{service.kind}</td>
                <td className="px-4 py-3 font-bold text-burgundy">
                  ₹{service.price}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {service.duration}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={service.active ? "success" : "secondary"}>
                    {service.active ? "Visible" : "Hidden"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Edit service"
                      onClick={() => openEdit(service)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Toggle visibility"
                      onClick={() => toggle(service)}
                    >
                      <Power />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit service" : "Add service"}
            </DialogTitle>
            <DialogDescription>
              Prices are shown in rupees on the booking page.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">Name</Label>
              <Input
                id="s-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="s-price">Price (₹)</Label>
                <Input
                  id="s-price"
                  type="number"
                  value={form.price}
                  onChange={(event) =>
                    setForm({ ...form, price: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-duration">Duration</Label>
                <Input
                  id="s-duration"
                  value={form.duration}
                  onChange={(event) =>
                    setForm({ ...form, duration: event.target.value })
                  }
                  placeholder="≈ 45 min"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-description">Description</Label>
              <Input
                id="s-description"
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-image">Image URL</Label>
              <Input
                id="s-image"
                value={form.image}
                onChange={(event) =>
                  setForm({ ...form, image: event.target.value })
                }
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
              Save service
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
