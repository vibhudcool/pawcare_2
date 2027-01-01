"use client";

import { Loader2, Plus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  resolveTicket,
  saveAnnouncement,
  savePlatformSettings,
  saveQuestion,
  toggleAchievementEnabled,
  toggleAnnouncementActive,
  toggleQuestionActive,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type ActionResultLike = { ok: boolean; error?: string; message?: string };

function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResultLike>, onSuccess?: () => void) => {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? "That did not work.");
        return;
      }
      toast.success(result.message ?? "Saved");
      onSuccess?.();
      router.refresh();
    });
  };
  return { pending, run };
}

export function QuestionForm() {
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("connection");
  const [active, setActive] = useState(true);
  const { pending, run } = useAction();

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor="question">New question</Label>
          <Input
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What is a small thing I do that makes you feel loved?"
            maxLength={240}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["connection", "memories", "future", "playful", "intimacy", "growth"].map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-[12.5px] text-muted">
          Active <Switch checked={active} onCheckedChange={setActive} />
        </label>
        <Button
          size="sm"
          disabled={pending || question.trim().length < 8}
          onClick={() =>
            run(
              () => saveQuestion({ question, category, active, scheduledDate: null }),
              () => setQuestion(""),
            )
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add question
        </Button>
      </div>
    </div>
  );
}

export function QuestionRowActions({ id, active }: { id: string; active: boolean }) {
  const { pending, run } = useAction();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => run(() => toggleQuestionActive({ id, active: !active }))}
      className="text-[11px]"
    >
      {active ? "Deactivate" : "Activate"}
    </Button>
  );
}

export function AnnouncementForm() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [level, setLevel] = useState<"info" | "success" | "warning">("info");
  const [active, setActive] = useState(true);
  const { pending, run } = useAction();

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <div className="space-y-1.5">
          <Label htmlFor="announcement-title">Title</Label>
          <Input id="announcement-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
        </div>
        <div className="space-y-1.5">
          <Label>Level</Label>
          <Select value={level} onValueChange={(value) => setLevel(value as typeof level)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="announcement-body">Message</Label>
        <Textarea id="announcement-body" rows={3} value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} />
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-[12.5px] text-muted">
          Publish now <Switch checked={active} onCheckedChange={setActive} />
        </label>
        <Button
          size="sm"
          disabled={pending || title.trim().length < 3 || body.trim().length < 3}
          onClick={() =>
            run(
              () => saveAnnouncement({ title, body, level, active, startsAt: null, endsAt: null }),
              () => {
                setTitle("");
                setBody("");
              },
            )
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Create announcement
        </Button>
      </div>
    </div>
  );
}

export function AnnouncementToggle({ id, active }: { id: string; active: boolean }) {
  const { pending, run } = useAction();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      className="text-[11px]"
      onClick={() => run(() => toggleAnnouncementActive({ id, active: !active }))}
    >
      {active ? "Unpublish" : "Publish"}
    </Button>
  );
}

export function TicketResolver({ ticketId }: { ticketId: string }) {
  const [status, setStatus] = useState<"open" | "in-progress" | "resolved">("in-progress");
  const [note, setNote] = useState("");
  const { pending, run } = useAction();

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
          <SelectTrigger className="h-8 w-36 text-[11.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="in-progress">In progress</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
          </SelectContent>
        </Select>
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Reply to the member…"
          className="h-8 max-w-sm flex-1 text-[11.5px]"
        />
        <Button size="sm" disabled={pending} onClick={() => run(() => resolveTicket({ ticketId, status, adminNote: note || undefined }))}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Update
        </Button>
      </div>
    </div>
  );
}

export function PlatformSettingsForm({
  initial,
}: {
  initial: { maintenanceMode: boolean; maintenanceMessage: string; registrationsOpen: boolean; announcementBanner: string };
}) {
  const [form, setForm] = useState(initial);
  const { pending, run } = useAction();

  return (
    <div className="space-y-4">
      <label className="flex items-center justify-between text-[13px] text-ink">
        Maintenance mode
        <Switch
          checked={form.maintenanceMode}
          onCheckedChange={(checked) => setForm((current) => ({ ...current, maintenanceMode: checked }))}
        />
      </label>
      <div className="space-y-1.5">
        <Label htmlFor="maintenance-message">Maintenance message</Label>
        <Input
          id="maintenance-message"
          value={form.maintenanceMessage}
          onChange={(event) => setForm((current) => ({ ...current, maintenanceMessage: event.target.value }))}
          maxLength={300}
        />
      </div>
      <label className="flex items-center justify-between text-[13px] text-ink">
        Registrations open
        <Switch
          checked={form.registrationsOpen}
          onCheckedChange={(checked) => setForm((current) => ({ ...current, registrationsOpen: checked }))}
        />
      </label>
      <div className="space-y-1.5">
        <Label htmlFor="banner">Announcement banner</Label>
        <Input
          id="banner"
          value={form.announcementBanner}
          onChange={(event) => setForm((current) => ({ ...current, announcementBanner: event.target.value }))}
          placeholder="Leave empty to hide the banner"
          maxLength={200}
        />
      </div>
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          run(() =>
            savePlatformSettings({
              maintenanceMode: form.maintenanceMode,
              maintenanceMessage: form.maintenanceMessage,
              registrationsOpen: form.registrationsOpen,
              announcementBanner: form.announcementBanner || null,
            }),
          )
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save platform settings
      </Button>
    </div>
  );
}

export function AchievementToggle({
  code,
  enabled,
}: {
  code: string;
  enabled: boolean;
}) {
  const { pending, run } = useAction();
  return (
    <Button
      size="sm"
      variant="ghost"
      className="text-[11px]"
      disabled={pending}
      onClick={() => run(() => toggleAchievementEnabled({ code, enabled: !enabled }))}
    >
      {enabled ? "Disable" : "Enable"}
    </Button>
  );
}
