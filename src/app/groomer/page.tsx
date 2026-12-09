import { redirect } from "next/navigation";
import { CalendarDays, PawPrint, Scissors, Star } from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Groomer } from "@/models/groomer.model";
import { GroomingRecord } from "@/models/grooming-record.model";
import { requireGroomerUser } from "@/lib/roles";
import { findGroomerByEmail } from "@/lib/roles";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { GroomerProfileForm } from "@/components/groomer/groomer-profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";

export const dynamic = "force-dynamic";

export const metadata = { title: "Groomer overview" };

export default async function GroomerOverviewPage() {
  const groomer = await requireGroomerUser();
  if (!groomer) redirect("/dashboard");

  const profile = await findGroomerByEmail(groomer.user.email);

  const [appointments, records] = profile
    ? await Promise.all([
        Appointment.find({ groomerId: String(profile._id) }).sort({
          appointmentDate: -1,
        }),
        GroomingRecord.find({ groomerId: String(profile._id) }),
      ])
    : [[], []];

  const upcoming = appointments.filter((a) =>
    ["pending", "confirmed", "in_progress"].includes(a.status)
  );
  const completed = appointments.filter((a) => a.status === "completed");
  const avgRating =
    records.filter((record) => record.rating > 0).length > 0
      ? (
          records
            .filter((record) => record.rating > 0)
            .reduce((sum, record) => sum + record.rating, 0) /
          records.filter((record) => record.rating > 0).length
        ).toFixed(1)
      : "—";

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Hi, ${(profile?.name ?? groomer.user.name).split(" ")[0]}`}
        description="Your grooming appointments, records and profile."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label="Upcoming visits" value={upcoming.length} tone="sky" />
        <StatCard icon={Scissors} label="Completed" value={completed.length} tone="pink" />
        <StatCard icon={PawPrint} label="Grooming records" value={records.length} tone="plain" />
        <StatCard icon={Star} label="Average rating" value={avgRating} tone="burgundy" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Next visits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {upcoming.length === 0 ? (
            <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
              Nothing scheduled right now.
            </p>
          ) : (
            upcoming.slice(0, 5).map((appointment) => (
              <div
                key={String(appointment._id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {appointment.petName ?? "Pet"} · {appointment.serviceName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {appointment.appointmentDate} · {appointment.timeSlot}
                  </p>
                </div>
                <AppointmentStatusBadge status={appointment.status} />
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <GroomerProfileForm
        profile={
          profile
            ? {
                name: profile.name,
                phone: profile.phone,
                bio: profile.bio,
                specialties: profile.specialties,
                image: profile.image,
              }
            : null
        }
      />
    </div>
  );
}
