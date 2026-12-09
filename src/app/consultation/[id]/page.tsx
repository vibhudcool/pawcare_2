import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Stethoscope,
  Video,
} from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { getSession } from "@/lib/session";
import { requireVetUser } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export const metadata = { title: "Consultation room" };

/**
 * The consultation "room". PawCare does not ship its own video-call
 * infrastructure, so this page shows the appointment, its status and a
 * preparation checklist instead of a fake call UI.
 */
export default async function ConsultationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const [appointment, vet] = await Promise.all([
    Appointment.findById(id),
    requireVetUser(),
  ]);

  if (!appointment) redirect("/dashboard/appointments");

  const isOwner = appointment.ownerId === session.user.id;
  const isDoctor =
    Boolean(vet?.doctor) &&
    String(vet?.doctor?._id ?? "") === appointment.doctorId;
  if (!isOwner && !isDoctor) redirect("/dashboard/appointments");

  const petDoc = await Pet.findById(appointment.petId);
  const confirmed = appointment.status === "confirmed";
  const live = appointment.status === "in_progress";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/70 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/25 text-burgundy">
              <Video className="h-4 w-4" />
            </span>
            PawCare Consultation
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/appointments">Back to appointments</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Card className="overflow-hidden">
            <div className="flex aspect-video flex-col items-center justify-center gap-4 bg-secondary/30 px-6 text-center">
              <span className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-burgundy/25 bg-card">
                <Stethoscope className="h-10 w-10 text-burgundy" />
              </span>
              <div>
                <p className="font-display text-xl font-semibold text-foreground">
                  {appointment.doctorName ?? "Your veterinarian"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {appointment.petName ? `${appointment.petName}'s ` : ""}
                  {appointment.mode === "video"
                    ? "video consultation"
                    : "in-clinic consultation"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <AppointmentStatusBadge status={appointment.status} />
                {live && (
                  <Badge variant="secondary">
                    <span className="mr-1 inline-block h-2 w-2 rounded-full bg-burgundy" />
                    In progress
                  </Badge>
                )}
              </div>
              <p className="max-w-md rounded-md bg-card/80 px-4 py-3 text-sm text-muted-foreground shadow-soft">
                {confirmed || live
                  ? "Your slot is confirmed. The PawCare team shares the video link with you shortly before the visit — please keep this page open."
                  : "Once the veterinarian confirms your slot, the video link will appear here. You can see the current status below."}
              </p>
            </div>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-3 p-5 text-sm">
                <p className="font-display text-base font-bold text-foreground">
                  Appointment details
                </p>
                {[
                  ["Pet", petDoc?.name ?? "Pet"],
                  ["Service", appointment.serviceName],
                  ["Doctor", appointment.doctorName || "—"],
                  [
                    "Schedule",
                    `${formatDate(appointment.appointmentDate)} · ${appointment.timeSlot}`,
                  ],
                  ["Mode", appointment.mode === "video" ? "Video call" : "In clinic"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4"
                  >
                    <span className="text-muted-foreground">{label}</span>
                    <span className="text-right font-semibold text-foreground">
                      {value}
                    </span>
                  </div>
                ))}
                {appointment.reason && (
                  <div className="border-t border-border pt-3">
                    <p className="mb-1 text-muted-foreground">Reason</p>
                    <p className="text-foreground">{appointment.reason}</p>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
                  <span className="text-muted-foreground">Status</span>
                  <AppointmentStatusBadge status={appointment.status} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 text-sm">
                <p className="mb-3 flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-burgundy" />
                  Before the visit
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                    Be ready a few minutes before your slot.
                  </li>
                  <li className="flex items-start gap-2">
                    <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                    Keep your pet, current medicines and any reports nearby.
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
                    If the slot is rescheduled, the new time is confirmed first.
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
