"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveAlbum } from "@/app/actions/memories";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AlbumDialog({ trigger }: { trigger?: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? <Button>New album</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New album</DialogTitle>
          <DialogDescription>Give it a name you will smile at in three years.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="album-title">Title</Label>
            <Input id="album-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Goa, December" maxLength={80} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="album-description">Description (optional)</Label>
            <Textarea
              id="album-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Sunburn, cheap sunglasses, the good kind of tired."
              maxLength={400}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={pending || title.trim().length === 0}
            onClick={() =>
              startTransition(async () => {
                const result = await saveAlbum({ title, description: description || undefined });
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Album created");
                setOpen(false);
                setTitle("");
                setDescription("");
                router.refresh();
              })
            }
          >
            {pending && <Loader2 className="size-4 animate-spin" />} Create album
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
