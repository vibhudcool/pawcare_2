import { redirect } from "next/navigation";
import {
  Award,
  CalendarDays,
  CalendarPlus,
  MessageSquareHeart,
  Star,
  Stethoscope,
} from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Certificate } from "@/models/certificate.model";
import { Feedback } from "@/models/feedback.model";
import { requireVetUser } from "@/lib/roles";
import { toFeedbackDTO } from "@/lib/mappers";
import { formatDate } from "@/lib/format";
import { todayString } from "@/lib/serialize";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { DoctorProfileForm } from "@/components/vet/doctor-profile-form";
import { ClinicDetailsForm } from "@/components/vet/clinic-details-form";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = { title: "Veterinarian overview" };

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5 text-amber-400">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={
            i < rating ? "h-3.5 w-3.5 fill-current" : "h-3.5 w-3.5 text-muted"
          }
        />
      ))}
    </span>
  );
}

export default async function VetOverviewPage() {
  const vet = await requireVetUser();
  if (!vet) redirect("/dashboard");

  if (!vet.doctor) {
    return (
      <div className="space-y-7">
        <PageHeader
          title="Set up your veterinarian profile"
          description="You're signed in as a vet. Create your doctor profile so pet parents can find and book you."
        />
        <DoctorProfileForm />
      </div>
    );
  }

  const doctorId = String(vet.doctor._id);

  const [appointments, pets, certificates, feedbacks] = await Promise.all([
    Appointment.find({ doctorId }),
    Pet.find(),
    Certificate.find({ doctorId }).sort({ createdAt: -1 }),
    Feedback.find({ doctorId }).sort({ createdAt: -1 }),
  ]);

  const petNames = new Map(pets.map((p) => [String(p._id), p.name]));
  const today = todayString();

  const upcoming = appointments.filter(
    (a) =>
      (a.status === "pending" ||
        a.status === "confirmed" ||
        a.status === "in_progress") &&
      a.appointmentDate >= today
  );
  const freeSlots = vet.doctor.slots.filter(
    (slot) => !slot.isBooked && slot.date >= today
  ).length;
  const ratingCount = feedbacks.length;
  const avgRating =
    ratingCount === 0
      ? 0
      : Math.round(
          (feedbacks.reduce((sum, f) => sum + f.rating, 0) / ratingCount) * 10
        ) / 10;

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Hello, ${vet.doctor.name}`}
        description={`${vet.doctor.specialty} · ${vet.doctor.qualification}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarDays}
          label="Upcoming visits"
          value={upcoming.length}
          tone="pink"
        />
        <StatCard
          icon={Award}
          label="Certificates"
          value={certificates.length}
          tone="sky"
        />
        <StatCard
          icon={Star}
          label="Average rating"
          value={`${avgRating} / 5`}
          tone="plain"
        />
        <StatCard
          icon={MessageSquareHeart}
          label="Feedback received"
          value={ratingCount}
          tone="burgundy"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ClinicDetailsForm
          initial={{
            clinicAddress: vet.doctor.clinicAddress,
            state: vet.doctor.state,
            city: vet.doctor.city,
          }}
        />

        <Card>
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
            <div>
              <p className="font-display text-base font-bold text-foreground">
                Where pet owners find you
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {[
                  vet.doctor.clinicAddress,
                  vet.doctor.city,
                  vet.doctor.state,
                ]
                  .filter(Boolean)
                  .join(", ") || "Add your clinic address, city and state →"}
              </p>
            </div>
            <p className="rounded-xl bg-secondary/60 px-3.5 py-2.5 text-xs text-muted-foreground">
              Doctors matching the owner&apos;s city or state are listed first
              under “Nearby to you”.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="font-display text-base font-bold text-foreground">
              Your free slots
            </p>
            <p className="text-sm text-muted-foreground">
              {freeSlots} bookable slot{freeSlots === 1 ? "" : "s"} visible to
              pet parents right now.
            </p>
          </div>
          <Button asChild>
            <Link href="/vet/slots">
              <CalendarPlus />
              Manage slots
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Next visits</CardTitle>
            <Link
              href="/vet/appointments"
              className="text-xs font-semibold text-burgundy hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 ? (
              <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
                No visits scheduled.
              </p>
            ) : (
              upcoming.slice(0, 4).map((a) => (
                <div
                  key={String(a._id)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {petNames.get(String(a.petId)) ?? "Pet"} ·{" "}
                      {a.serviceName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(a.appointmentDate)} · {a.timeSlot}
                    </p>
                  </div>
                  <AppointmentStatusBadge status={a.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent feedback</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {feedbacks.length === 0 ? (
              <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
                No feedback yet — it appears here after a visit is completed.
              </p>
            ) : (
              feedbacks.slice(0, 4).map((feedback) => {
                const dto = toFeedbackDTO(feedback);
                return (
                  <div
                    key={dto.id}
                    className="rounded-xl border border-border px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-foreground">
                        {dto.ownerName || "Pet parent"}
                      </p>
                      <Stars rating={dto.rating} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {dto.message}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
