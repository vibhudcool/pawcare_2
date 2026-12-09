"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Loader2,
  Plus,
  Stethoscope,
  Video,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  cancelConsultation,
  requestConsultation,
} from "@/app/actions/consultations";
import type { AppointmentDTO, DoctorDTO } from "@/types";
import { TIME_SLOTS } from "@/lib/constants";
import { todayString } from "@/lib/serialize";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";

export function ConsultationClient({
  consultations,
  pets,
  doctors,
}: {
  consultations: AppointmentDTO[];
  pets: { id: string; name: string }[];
  doctors: DoctorDTO[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [petId, setPetId] = React.useState("");
  const [doctorId, setDoctorId] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [preferredDate, setPreferredDate] = React.useState("");
  const [preferredTime, setPreferredTime] = React.useState(TIME_SLOTS[0]);
  const [notes, setNotes] = React.useState("");
  const [pending, startTransition] = React.useTransition();

  const sorted = [...consultations].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  function submit() {
    startTransition(async () => {
      const result = await requestConsultation({
        petId,
        doctorId,
        reason,
        preferredDate,
        preferredTime,
        notes,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Consultation requested. We will confirm the slot soon.");
      setOpen(false);
      setReason("");
      setNotes("");
      router.refresh();
    });
  }

  function cancel(id: string) {
    startTransition(async () => {
      const result = await cancelConsultation(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Consultation cancelled.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Online consultations"
        description="Pick a vet, request a video consult and follow it from request to done."
      >
        <Button
          onClick={() => {
            setPetId(pets[0]?.id ?? "");
            setDoctorId(doctors[0]?.id ?? "");
            setOpen(true);
          }}
          disabled={pets.length === 0 || doctors.length === 0}
        >
          <Plus />
          Request consultation
        </Button>
      </PageHeader>

      {sorted.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No consultations yet"
          description="Request a video consult and track its status right here."
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((consultation) => (
            <div
              key={consultation.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/25 text-burgundy">
                  <Video className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {consultation.doctorName || "Veterinarian"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {consultation.petName ?? "Pet"} ·{" "}
                    {formatDate(consultation.appointmentDate)} ·{" "}
                    {consultation.timeSlot}
                  </p>
                  {consultation.reason && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {consultation.reason}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <AppointmentStatusBadge status={consultation.status} />
                {(consultation.status === "pending" ||
                  consultation.status === "confirmed") && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => cancel(consultation.id)}
                  >
                    <XCircle />
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request a consultation</DialogTitle>
            <DialogDescription>
              Choose a veterinarian and a preferred slot — we confirm every
              request before the visit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pet</Label>
              <Select value={petId} onValueChange={setPetId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a pet" />
                </SelectTrigger>
                <SelectContent>
                  {pets.map((pet) => (
                    <SelectItem key={pet.id} value={pet.id}>
                      {pet.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Veterinarian</Label>
              <Select value={doctorId} onValueChange={setDoctorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a veterinarian" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((doctor) => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      {doctor.name} · {doctor.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-reason">Reason for the visit</Label>
              <Textarea
                id="c-reason"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Symptoms, behaviour changes, follow-up question…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-date">Preferred date</Label>
                <Input
                  id="c-date"
                  type="date"
                  min={todayString()}
                  value={preferredDate}
                  onChange={(event) => setPreferredDate(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Preferred time</Label>
                <Select value={preferredTime} onValueChange={setPreferredTime}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((slot) => (
                      <SelectItem key={slot} value={slot}>
                        {slot}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
              <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-burgundy" />
              PawCare arranges the video call link once the vet confirms your
              slot — no account is needed on a third-party tool.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Send request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
