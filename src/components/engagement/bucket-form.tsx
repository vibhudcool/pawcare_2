"use client";

import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveBucketItem } from "@/app/actions/engagement";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BUCKET_CATEGORY_LABELS } from "@/lib/constants";

export function BucketForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("travel");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [targetDate, setTargetDate] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Add a dream
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Something to do together</DialogTitle>
          <DialogDescription>Small or enormous — both belong here.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bucket-title">What is it?</Label>
            <Input
              id="bucket-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Watch a sunrise from a hill"
              maxLength={140}
            />
          </div>
          <div className="grid gap-3 grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(BUCKET_CATEGORY_LABELS).map(([value, meta]) => (
                    <SelectItem key={value} value={value}>
                      {meta.emoji} {meta.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as typeof priority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Someday</SelectItem>
                  <SelectItem value="medium">Soon</SelectItem>
                  <SelectItem value="high">This year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bucket-date">Target date (optional)</Label>
            <Input id="bucket-date" type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bucket-description">Notes (optional)</Label>
            <Textarea
              id="bucket-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1000}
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
                const result = await saveBucketItem({
                  title,
                  description: description || undefined,
                  category,
                  priority,
                  targetDate: targetDate ? new Date(targetDate).toISOString() : null,
                });
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Added to your list");
                setOpen(false);
                setTitle("");
                setDescription("");
                setTargetDate("");
                router.refresh();
              })
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
