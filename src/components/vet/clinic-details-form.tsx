"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { updateClinicDetails } from "@/app/actions/doctors";
import {
  clinicDetailsSchema,
  type ClinicDetailsInput,
} from "@/lib/validations/doctor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ClinicDetailsForm({
  initial,
}: {
  initial: { clinicAddress: string; state: string; city: string };
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const form = useForm<ClinicDetailsInput>({
    resolver: zodResolver(clinicDetailsSchema),
    defaultValues: {
      clinicAddress: initial.clinicAddress,
      state: initial.state,
      city: initial.city,
    },
  });

  function onSubmit(values: ClinicDetailsInput) {
    startTransition(async () => {
      const result = await updateClinicDetails(values);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Clinic details updated.");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-burgundy" />
          Clinic location
        </CardTitle>
        <CardDescription>
          Pet owners in your city or state see you under “Nearby to you”.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="clinic-address">Clinic address</Label>
            <Input
              id="clinic-address"
              placeholder="Shop 4, Green Avenue, near Clock Tower"
              {...form.register("clinicAddress")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="clinic-city">City</Label>
              <Input
                id="clinic-city"
                placeholder="e.g. Phagwara"
                {...form.register("city")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-state">State</Label>
              <Input
                id="clinic-state"
                placeholder="e.g. Punjab"
                {...form.register("state")}
              />
            </div>
          </div>
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? "Saving…" : "Save location"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
