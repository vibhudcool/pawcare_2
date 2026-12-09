"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MapPin, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { createDoctorProfile } from "@/app/actions/doctors";
import {
  doctorProfileSchema,
  type DoctorProfileInput,
} from "@/lib/validations/doctor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DoctorProfileForm() {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const form = useForm<DoctorProfileInput>({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: {
      name: "",
      qualification: "",
      specialty: "",
      experienceYears: 0,
      bio: "",
      image: "",
      clinicAddress: "",
      state: "",
      city: "",
    },
  });

  function onSubmit(values: DoctorProfileInput) {
    startTransition(async () => {
      const result = await createDoctorProfile(values);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Doctor profile created! Add your free slots next.");
      router.refresh();
    });
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Stethoscope className="text-burgundy" />
          Create your doctor profile
        </CardTitle>
        <CardDescription>
          Pet parents see this profile when they choose you for a consultation.
          We use your signed-in email as the login, so you don&apos;t need to
          enter it again.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="doc-name">Full name</Label>
            <Input
              id="doc-name"
              placeholder="Dr. Your Name"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs font-medium text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doc-qual">Qualification</Label>
              <Input
                id="doc-qual"
                placeholder="B.V.Sc & A.H."
                {...form.register("qualification")}
              />
              {form.formState.errors.qualification && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.qualification.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-exp">Experience (years)</Label>
              <Input
                id="doc-exp"
                type="number"
                min={0}
                {...form.register("experienceYears", { valueAsNumber: true })}
              />
              {form.formState.errors.experienceYears && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.experienceYears.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doc-specialty">Specialty</Label>
            <Input
              id="doc-specialty"
              placeholder="e.g. Skin & Coat Care"
              {...form.register("specialty")}
            />
            {form.formState.errors.specialty && (
              <p className="text-xs font-medium text-destructive">
                {form.formState.errors.specialty.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doc-bio">Short bio (optional)</Label>
            <Textarea
              id="doc-bio"
              placeholder="A sentence or two about how you work with pets…"
              {...form.register("bio")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doc-clinic">Clinic address</Label>
            <Input
              id="doc-clinic"
              placeholder="Shop 4, Green Avenue, near Clock Tower"
              {...form.register("clinicAddress")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doc-city">City</Label>
              <Input
                id="doc-city"
                placeholder="e.g. Phagwara"
                {...form.register("city")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-state">State</Label>
              <Input
                id="doc-state"
                placeholder="e.g. Punjab"
                {...form.register("state")}
              />
            </div>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-burgundy" />
            Pet owners in your city or state will see you under “Nearby to you”.
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="doc-image">Photo URL (optional)</Label>
            <Input
              id="doc-image"
              type="url"
              placeholder="https://example.com/your-photo.jpg"
              {...form.register("image")}
            />
            {form.formState.errors.image && (
              <p className="text-xs font-medium text-destructive">
                {form.formState.errors.image.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? "Creating…" : "Create doctor profile"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
