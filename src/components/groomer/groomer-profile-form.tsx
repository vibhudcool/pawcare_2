"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { upsertGroomerProfile } from "@/app/actions/groomer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function GroomerProfileForm({
  profile,
}: {
  profile: {
    name: string;
    phone: string;
    bio: string;
    specialties: string[];
    image: string;
  } | null;
}) {
  const router = useRouter();
  const [name, setName] = React.useState(profile?.name ?? "");
  const [phone, setPhone] = React.useState(profile?.phone ?? "");
  const [bio, setBio] = React.useState(profile?.bio ?? "");
  const [specialties, setSpecialties] = React.useState(
    profile?.specialties?.join(", ") ?? ""
  );
  const [image, setImage] = React.useState(profile?.image ?? "");
  const [pending, startTransition] = React.useTransition();

  function save() {
    startTransition(async () => {
      const result = await upsertGroomerProfile({
        name,
        phone,
        bio,
        image,
        specialties: specialties
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        active: true,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Profile saved.");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your groomer profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="gp-name">Full name</Label>
            <Input
              id="gp-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-phone">Phone</Label>
            <Input
              id="gp-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gp-specialties">Specialties</Label>
          <Input
            id="gp-specialties"
            value={specialties}
            onChange={(event) => setSpecialties(event.target.value)}
            placeholder="e.g. Poodle cuts, de-shedding, cat grooming"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gp-bio">About you</Label>
          <Textarea
            id="gp-bio"
            rows={3}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gp-image">Photo URL</Label>
          <Input
            id="gp-image"
            value={image}
            onChange={(event) => setImage(event.target.value)}
            placeholder="https://…"
          />
        </div>
        <Button onClick={save} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          Save profile
        </Button>
      </CardContent>
    </Card>
  );
}
