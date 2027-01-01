"use client";

import { Loader2, Plus, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveMemory } from "@/app/actions/memories";
import { MediaUploader } from "@/components/media/media-uploader";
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
import { MEMORY_CATEGORY_LABELS, MOOD_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Attachment, MemoryCategory, Mood } from "@/types";

export function MemoryDialog({
  albums,
  trigger,
}: {
  albums: { id: string; title: string }[];
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<MemoryCategory>("special-moment");
  const [mood, setMood] = useState<Mood | null>(null);
  const [favorite, setFavorite] = useState(false);
  const [albumId, setAlbumId] = useState<string>("none");
  const [media, setMedia] = useState<Attachment[]>([]);

  const reset = () => {
    setTitle("");
    setDescription("");
    setDate(new Date().toISOString().slice(0, 10));
    setLocation("");
    setCategory("special-moment");
    setMood(null);
    setFavorite(false);
    setAlbumId("none");
    setMedia([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="size-4" /> Add a memory
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Keep a memory</DialogTitle>
          <DialogDescription>
            Photos, words, where you were. Only the two of you can ever open this.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="memory-title">Title</Label>
            <Input
              id="memory-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="The night we missed the last train"
              maxLength={140}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="memory-date">When</Label>
              <Input id="memory-date" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setDate(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="memory-location">Where (optional)</Label>
              <Input
                id="memory-location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Bandra, Mumbai"
                maxLength={120}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={(value) => setCategory(value as MemoryCategory)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(MEMORY_CATEGORY_LABELS).map(([value, meta]) => (
                  <SelectItem key={value} value={value}>
                    {meta.emoji} {meta.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Mood of the moment</Label>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMood(mood === option.value ? null : option.value)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11.5px] transition-colors",
                    mood === option.value
                      ? "border-transparent bg-rose-lavender text-white"
                      : "border-[var(--line)] text-muted hover:border-rose-300",
                  )}
                >
                  {option.emoji} {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="memory-description">Description (optional)</Label>
            <Textarea
              id="memory-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="We talked until the station lights went off…"
              maxLength={4000}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Photos, videos, voice notes</Label>
            <MediaUploader kind="image" context="memory" value={media} onChange={setMedia} max={8} label="Add photos" />
            <MediaUploader kind="video" context="memory" value={media} onChange={setMedia} max={8} label="Add video" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFavorite(!favorite)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px]",
                favorite ? "border-rose-300 bg-rose-50 text-deeprose dark:bg-rose-300/10" : "border-[var(--line)] text-muted",
              )}
            >
              <Star className={cn("size-3.5", favorite && "fill-current")} /> Favourite
            </button>
            {albums.length > 0 && (
              <Select value={albumId} onValueChange={setAlbumId}>
                <SelectTrigger className="h-9 w-auto min-w-[10rem] text-[12px]">
                  <SelectValue placeholder="Album" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No album</SelectItem>
                  {albums.map((album) => (
                    <SelectItem key={album.id} value={album.id}>
                      {album.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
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
                const result = await saveMemory({
                  title,
                  description: description || undefined,
                  date,
                  location: location || undefined,
                  category,
                  mood,
                  isFavorite: favorite,
                  media,
                  albumId: albumId === "none" ? null : albumId,
                });
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success(result.message ?? "Memory saved");
                setOpen(false);
                reset();
                router.refresh();
              })
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Save memory
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
