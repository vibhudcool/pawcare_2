"use client";

import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveProfile } from "@/app/actions/profile";
import { MediaUploader } from "@/components/media/media-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TIMEZONES } from "@/lib/constants";
import type { Attachment } from "@/types";

export function ProfileEditor({
  initial,
}: {
  initial: {
    fullName: string;
    nickname: string;
    bio: string;
    timezone: string;
    dateOfBirth: string;
    avatarUrl: string | null;
  };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [avatar, setAvatar] = useState<Attachment[]>(
    initial.avatarUrl ? [{ kind: "image", url: initial.avatarUrl }] : [],
  );
  const [pending, startTransition] = useTransition();

  const set = (key: keyof typeof form) => (value: string) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="full-name">Full name</Label>
          <Input id="full-name" value={form.fullName} onChange={(event) => set("fullName")(event.target.value)} maxLength={80} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nickname">Display name</Label>
          <Input
            id="nickname"
            value={form.nickname}
            onChange={(event) => set("nickname")(event.target.value)}
            maxLength={40}
            placeholder="What they call you"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dob">Birthday</Label>
          <Input id="dob" type="date" value={form.dateOfBirth} onChange={(event) => set("dateOfBirth")(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Timezone</Label>
          <Select value={form.timezone} onValueChange={set("timezone")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {TIMEZONES.map((zone) => (
                <SelectItem key={zone} value={zone}>
                  {zone}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bio">About you</Label>
        <Textarea id="bio" rows={3} value={form.bio} onChange={(event) => set("bio")(event.target.value)} maxLength={280} />
        <p className="text-[11px] text-muted">{form.bio.length} / 280</p>
      </div>

      <div className="space-y-1.5">
        <Label>Profile photo</Label>
        <MediaUploader
          kind="image"
          context="avatar"
          value={avatar}
          max={1}
          label="Upload a photo"
          onChange={(next) => setAvatar(next.slice(-1))}
        />
      </div>

      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await saveProfile({
              fullName: form.fullName,
              nickname: form.nickname || null,
              bio: form.bio || null,
              timezone: form.timezone,
              dateOfBirth: form.dateOfBirth || null,
              avatarUrl: avatar[0]?.url || null,
              coverUrl: null,
            });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Profile saved");
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save profile
      </Button>
    </div>
  );
}
