"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Award, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCertificate } from "@/app/actions/certificates";
import type { CertificateDTO } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { CertificateFormDialog } from "@/components/vet/certificate-form-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CertificatesClient({
  certificates,
}: {
  certificates: CertificateDTO[];
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CertificateDTO | null>(null);
  const [deleting, setDeleting] = React.useState<CertificateDTO | null>(null);
  const [viewing, setViewing] = React.useState<CertificateDTO | null>(null);
  const [pending, startTransition] = React.useTransition();

  function handleDelete() {
    if (!deleting) return;
    const certificate = deleting;
    startTransition(async () => {
      const result = await deleteCertificate(certificate.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Certificate deleted.");
      setDeleting(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Certificates"
        description="Show pet parents your qualifications and specialisations."
      >
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus />
          Add certificate
        </Button>
      </PageHeader>

      {certificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates yet"
          description="Add your degrees and specialisations so pet parents can see your credentials."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus />
              Add your first certificate
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certificates.map((certificate) => (
            <Card key={certificate.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                {certificate.image && (
                  <button
                    type="button"
                    onClick={() => setViewing(certificate)}
                    className="mb-3 overflow-hidden rounded-xl border border-border bg-secondary/50"
                    aria-label={`View ${certificate.title} certificate`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={certificate.image}
                      alt={certificate.title}
                      className="h-32 w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </button>
                )}
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/40 text-burgundy">
                    <Award className="h-5 w-5" />
                  </span>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Edit certificate"
                      onClick={() => {
                        setEditing(certificate);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete certificate"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleting(certificate)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-foreground">
                  {certificate.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {certificate.issuingOrganization}
                </p>
                <p className="mt-auto pt-3 text-xs font-bold text-burgundy">
                  {certificate.year}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Certificate image viewer */}
      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{viewing?.title}</DialogTitle>
            <DialogDescription>
              {viewing?.issuingOrganization} · {viewing?.year}
            </DialogDescription>
          </DialogHeader>
          {viewing?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={viewing.image}
              alt={viewing.title}
              className="max-h-[70vh] w-full rounded-xl border border-border object-contain"
            />
          )}
        </DialogContent>
      </Dialog>

      <CertificateFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        certificate={editing}
      />

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this certificate?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleting?.title}&rdquo; will no longer be shown to pet
              parents.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={pending}
            >
              <Trash2 />
              {pending ? "Deleting…" : "Yes, delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
