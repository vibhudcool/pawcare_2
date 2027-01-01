"use client";

import { Loader2, Lock, MailPlus, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { writeFutureLetter, writeOpenWhenLetter } from "@/app/actions/letters";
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
import { LETTER_TEMPLATES, OPEN_WHEN_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function LetterComposer({ mode, partnerName }: { mode: "future" | "open-when"; partnerName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [template, setTemplate] = useState("blank");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [unlockAt, setUnlockAt] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() + 6);
    return date.toISOString().slice(0, 10);
  });
  const [category, setCategory] = useState("miss-me");

  const minDate = useMemo(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), []);

  const applyTemplate = (id: string) => {
    setTemplate(id);
    const found = LETTER_TEMPLATES.find((item) => item.id === id);
    if (found && id !== "blank") {
      setTitle(found.title);
      setContent(found.body);
    }
  };

  const submit = () => {
    startTransition(async () => {
      if (mode === "future") {
        const result = await writeFutureLetter({
          title,
          content,
          unlockAt: new Date(`${unlockAt}T09:00:00.000Z`).toISOString(),
          template,
        });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(result.message ?? "Letter sealed");
        setOpen(false);
        setTitle("");
        setContent("");
        router.refresh();
        return;
      }

      const result = await writeOpenWhenLetter({ title, content, openWhenCategory: category });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Letter saved for the day they need it");
      setOpen(false);
      setTitle("");
      setContent("");
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <MailPlus className="size-4" />
          {mode === "future" ? "Write a future letter" : "Write an open-when letter"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{mode === "future" ? "A letter for later" : `For ${partnerName}, for a hard day`}</DialogTitle>
          <DialogDescription>
            {mode === "future"
              ? "The content is not sent to anyone — including the recipient's browser — until the unlock moment set here. It is checked against the server clock, not theirs."
              : "These letters are always available to them, filed under the feeling they describe."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {mode === "future" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Template</Label>
                <Select value={template} onValueChange={applyTemplate}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LETTER_TEMPLATES.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="unlock">Unlocks on</Label>
                <Input
                  id="unlock"
                  type="date"
                  min={minDate}
                  value={unlockAt}
                  onChange={(event) => setUnlockAt(event.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>When should they open it?</Label>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(OPEN_WHEN_LABELS).map(([value, meta]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCategory(value)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11.5px] transition-colors",
                      category === value
                        ? "border-transparent bg-rose-lavender text-white"
                        : "border-[var(--line)] text-muted hover:border-rose-300",
                    )}
                  >
                    {meta.emoji} {meta.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="letter-title">Title</Label>
            <Input
              id="letter-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={mode === "future" ? "Read this in six months" : "Open when you miss me"}
              maxLength={140}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="letter-content">Letter</Label>
            <Textarea
              id="letter-content"
              rows={10}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write it the way you'd say it out loud…"
              maxLength={20_000}
            />
            <p className="text-[11px] text-muted">{content.length} / 20000 characters</p>
          </div>
        </div>

        <DialogFooter>
          <p className="mr-auto hidden items-center gap-1.5 text-[11px] text-muted sm:flex">
            <Lock className="size-3" /> Stored privately for your room
          </p>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button disabled={pending || !title.trim() || !content.trim()} onClick={submit}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {mode === "future" ? "Seal letter" : "Save letter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
