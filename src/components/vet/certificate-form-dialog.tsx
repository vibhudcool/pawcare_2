"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCertificate,
  updateCertificate,
} from "@/app/actions/certificates";
import {
  certificateSchema,
  type CertificateInput,
} from "@/lib/validations/certificate";
import type { CertificateDTO } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CertificateFormDialog({
  open,
  onOpenChange,
  certificate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  certificate: CertificateDTO | null;
}) {
  const [pending, startTransition] = React.useTransition();
  const isEdit = Boolean(certificate);

  const form = useForm<CertificateInput>({
    resolver: zodResolver(certificateSchema),
    defaultValues: {
      title: certificate?.title ?? "",
      issuingOrganization: certificate?.issuingOrganization ?? "",
      year: certificate?.year ?? "",
      image: certificate?.image ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        title: certificate?.title ?? "",
        issuingOrganization: certificate?.issuingOrganization ?? "",
        year: certificate?.year ?? "",
        image: certificate?.image ?? "",
      });
    }
  }, [open, certificate, form]);

  function onSubmit(values: CertificateInput) {
    startTransition(async () => {
      const result = isEdit
        ? await updateCertificate(certificate!.id, values)
        : await createCertificate(values);

      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(isEdit ? "Certificate updated." : "Certificate added.");
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit certificate" : "Add a certificate"}
          </DialogTitle>
          <DialogDescription>
            These qualifications are shown to pet parents when they choose you
            as their veterinarian.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="cert-title">Certificate title</Label>
            <Input
              id="cert-title"
              placeholder="e.g. Advanced Canine Surgery"
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs font-medium text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cert-org">Issuing organisation</Label>
              <Input
                id="cert-org"
                placeholder="e.g. Indian Veterinary Council"
                {...form.register("issuingOrganization")}
              />
              {form.formState.errors.issuingOrganization && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.issuingOrganization.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cert-year">Year</Label>
              <Input
                id="cert-year"
                placeholder="e.g. 2021"
                maxLength={4}
                {...form.register("year")}
              />
              {form.formState.errors.year && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.year.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cert-image">Certificate image URL (optional)</Label>
            <Input
              id="cert-image"
              type="url"
              placeholder="https://example.com/certificate.jpg"
              {...form.register("image")}
            />
            {form.formState.errors.image && (
              <p className="text-xs font-medium text-destructive">
                {form.formState.errors.image.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {pending ? "Saving…" : isEdit ? "Save changes" : "Add certificate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
