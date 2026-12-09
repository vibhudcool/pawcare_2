"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createAdoptionListing,
  deleteAdoptionListing,
  inquireAdoption,
  setAdoptionStatus,
  updateAdoptionListing,
} from "@/app/actions/adoption";
import type { AdoptionDTO } from "@/types";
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
  petName: string;
  type: string;
  breed: string;
  age: string;
  gender: string;
  description: string;
  image: string;
  city: string;
  state: string;
}

const EMPTY: FormState = {
  petName: "",
  type: "Dog",
  breed: "",
  age: "",
  gender: "Unknown",
  description: "",
  image: "",
  city: "",
  state: "",
};

export function AdoptionClient({
  listings,
  canManage,
  isAdmin,
}: {
  listings: AdoptionDTO[];
  canManage: boolean;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdoptionDTO | null>(null);
  const [deleting, setDeleting] = React.useState<AdoptionDTO | null>(null);
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [inquiryFor, setInquiryFor] = React.useState<AdoptionDTO | null>(null);
  const [inquiry, setInquiry] = React.useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [pending, startTransition] = React.useTransition();

  const visible = listings.filter((listing) =>
    isAdmin ? true : listing.status === "available"
  );

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function openEdit(listing: AdoptionDTO) {
    setEditing(listing);
    setForm({
      petName: listing.petName,
      type: listing.type,
      breed: listing.breed,
      age: listing.age,
      gender: listing.gender,
      description: listing.description,
      image: listing.image,
      city: listing.city,
      state: listing.state,
    });
    setOpen(true);
  }

  function save() {
    startTransition(async () => {
      const result = editing
        ? await updateAdoptionListing(editing.id, form)
        : await createAdoptionListing(form);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Listing updated." : "Pet listed for adoption.");
      setOpen(false);
      router.refresh();
    });
  }

  function mark(listing: AdoptionDTO, status: "available" | "adopted") {
    startTransition(async () => {
      const result = await setAdoptionStatus(listing.id, status);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(status === "adopted" ? "Marked as adopted." : "Reopened.");
      router.refresh();
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      const result = await deleteAdoptionListing(deleting.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Listing deleted.");
      setDeleting(null);
      router.refresh();
    });
  }

  function sendInquiry() {
    if (!inquiryFor) return;
    startTransition(async () => {
      const result = await inquireAdoption({ listingId: inquiryFor.id, ...inquiry });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Inquiry sent! The pet's guardian will get back to you.");
      setInquiryFor(null);
      setInquiry({ name: "", email: "", phone: "", message: "" });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {visible.length} pet{visible.length === 1 ? "" : "s"} looking for a home
        </p>
        {canManage && (
          <Button onClick={openCreate} size="sm">
            <Plus />
            List a pet
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing listed yet"
          description="New adoption listings appear here as they are published."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((listing) => (
            <article
              key={listing.id}
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="relative h-48 bg-secondary">
                {listing.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={listing.image}
                    alt={listing.petName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No photo
                  </span>
                )}
                <span className="absolute left-3 top-3">
                  <Badge
                    variant={listing.status === "adopted" ? "success" : "secondary"}
                  >
                    {listing.status === "adopted" ? "Adopted" : "Available"}
                  </Badge>
                </span>
              </div>
              <div className="space-y-2 p-4">
                <p className="text-sm font-bold text-foreground">{listing.petName}</p>
                <p className="text-xs text-muted-foreground">
                  {listing.type}
                  {listing.breed ? ` · ${listing.breed}` : ""}
                  {listing.age ? ` · ${listing.age}` : ""}
                  {listing.gender !== "Unknown" ? ` · ${listing.gender}` : ""}
                </p>
                {(listing.city || listing.state) && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 text-burgundy" />
                    {listing.city}
                    {listing.state ? `, ${listing.state}` : ""}
                  </p>
                )}
                {listing.description && (
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {listing.description}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {listing.inquiryCount} inquire{listing.inquiryCount === 1 ? "y" : "ies"}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {listing.status === "available" && (
                    <Button
                      size="sm"
                      onClick={() => setInquiryFor(listing)}
                    >
                      <Heart />
                      I&apos;m interested
                    </Button>
                  )}
                  {canManage && (
                    <>
                      {listing.status === "available" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => mark(listing, "adopted")}
                        >
                          <Check />
                          Mark adopted
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => mark(listing, "available")}
                        >
                          Reopen
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(listing)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleting(listing)}
                      >
                        <Trash2 />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit listing" : "List a pet for adoption"}
            </DialogTitle>
            <DialogDescription>
              Add a photo and a little about their personality.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="a-name">Pet name</Label>
                <Input
                  id="a-name"
                  value={form.petName}
                  onChange={(event) =>
                    setForm({ ...form, petName: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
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
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="a-breed">Breed</Label>
                <Input
                  id="a-breed"
                  value={form.breed}
                  onChange={(event) =>
                    setForm({ ...form, breed: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-age">Age</Label>
                <Input
                  id="a-age"
                  value={form.age}
                  onChange={(event) =>
                    setForm({ ...form, age: event.target.value })
                  }
                  placeholder="e.g. 8 months"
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
              <Label htmlFor="a-description">Description</Label>
              <Textarea
                id="a-description"
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Temperament, training, good with children or other pets…"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-image">Photo URL</Label>
              <Input
                id="a-image"
                value={form.image}
                onChange={(event) =>
                  setForm({ ...form, image: event.target.value })
                }
                placeholder="https://…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="a-city">City</Label>
                <Input
                  id="a-city"
                  value={form.city}
                  onChange={(event) =>
                    setForm({ ...form, city: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-state">State</Label>
                <Input
                  id="a-state"
                  value={form.state}
                  onChange={(event) =>
                    setForm({ ...form, state: event.target.value })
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
              {editing ? "Save changes" : "Publish listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={inquiryFor !== null}
        onOpenChange={(open) => {
          if (!open) setInquiryFor(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adoption inquiry</DialogTitle>
            <DialogDescription>
              Your message goes straight to {inquiryFor?.createdByName || "the person listing"}{" "}
              {inquiryFor?.petName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="i-name">Your name</Label>
                <Input
                  id="i-name"
                  value={inquiry.name}
                  onChange={(event) =>
                    setInquiry({ ...inquiry, name: event.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="i-email">Email</Label>
                <Input
                  id="i-email"
                  type="email"
                  value={inquiry.email}
                  onChange={(event) =>
                    setInquiry({ ...inquiry, email: event.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-phone">Phone (optional)</Label>
              <Input
                id="i-phone"
                value={inquiry.phone}
                onChange={(event) =>
                  setInquiry({ ...inquiry, phone: event.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="i-message">Message</Label>
              <Textarea
                id="i-message"
                rows={4}
                value={inquiry.message}
                onChange={(event) =>
                  setInquiry({ ...inquiry, message: event.target.value })
                }
                placeholder="Tell them about your home and why you'd be a good match…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInquiryFor(null)}>
              Cancel
            </Button>
            <Button onClick={sendInquiry} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Send inquiry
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
            <DialogTitle>Delete this listing?</DialogTitle>
            <DialogDescription>
              {deleting?.petName} will be removed from the adoption board.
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
