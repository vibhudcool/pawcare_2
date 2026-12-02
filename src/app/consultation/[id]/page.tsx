import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  Mic,
  MicOff,
  PhoneOff,
  Stethoscope,
  Video,
  VideoOff,
} from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { getSession } from "@/lib/session";
import { requireVetUser } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";

export const dynamic = "force-dynamic";

export const metadata = { title: "Video consultation" };

export default async function ConsultationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const [appointment, pet, vet] = await Promise.all([
    Appointment.findById(id),
    Pet.findOne({ _id: id }).catch(() => null),
    requireVetUser(),
  ]);

  if (!appointment) redirect("/dashboard/appointments");

  const isOwner = appointment.ownerId === session.user.id;
  const isDoctor = vet?.doctor && String(vet.doctor._id) === appointment.doctorId;
  if (!isOwner && !isDoctor) redirect("/dashboard/appointments");

  const petDoc = await Pet.findById(appointment.petId);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/70 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 font-display text-lg font-extrabold text-foreground">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Video className="h-4 w-4" />
            </span>
            PawCare Video Consult
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/appointments">Back to appointments</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* Video area */}
          <Card className="overflow-hidden">
            <div className="relative flex aspect-video flex-col items-center justify-center gap-4 bg-gradient-to-br from-secondary via-card to-primary/10">
              <div className="absolute inset-0 bg-dots opacity-40" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-primary/20 bg-card shadow-lift">
                <Stethoscope className="h-10 w-10 text-primary" />
              </div>
              <div className="relative text-center">
                <p className="font-display text-xl font-extrabold text-foreground">
                  {appointment.doctorName ?? "Your veterinarian"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {appointment.mode === "video"
                    ? "Video consultation room"
                    : "Consultation details"}
                </p>
              </div>
              <div className="relative flex gap-2">
                <Button variant="outline" size="sm" disabled>
                  <MicOff />
                  Muted
                </Button>
                <Button variant="outline" size="sm" disabled>
                  <VideoOff />
                  Camera off
                </Button>
              </div>
              <p className="relative max-w-sm rounded-full bg-card/80 px-4 py-2 text-center text-xs text-muted-foreground shadow-soft">
                This is a demo room — connect a WebRTC provider (or Razorpay
                + a video SDK) to go live.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 border-t border-border bg-card px-4 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <Mic className="h-4 w-4" />
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <Video className="h-4 w-4" />
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
                <PhoneOff className="h-4 w-4" />
              </span>
            </div>
          </Card>

          {/* Details */}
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
                <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
                  <span className="text-muted-foreground">Status</span>
                  <AppointmentStatusBadge status={appointment.status} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 text-sm">
                <p className="mb-2 flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  How it works
                </p>
                <ol className="list-decimal space-y-1.5 pl-5 text-muted-foreground">
                  <li>Be ready a few minutes before your slot.</li>
                  <li>Keep your pet, any medicines and reports nearby.</li>
                  <li>The doctor joins this room at the scheduled time.</li>
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
