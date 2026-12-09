import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarCheck2,
  CalendarDays,
  MessageSquareHeart,
  PawPrint,
  Star,
  Syringe,
  UserPlus,
  Users,
} from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Vaccination } from "@/models/vaccination.model";
import { Feedback } from "@/models/feedback.model";
import { requireAdminUser } from "@/lib/roles";
import { getDatabase } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const db = await getDatabase();
  const [userCount, newestUsers, pets, appointments, vaccinationCount, feedbacks] =
    await Promise.all([
      db.collection("user").countDocuments(),
      db
        .collection("user")
        .find({}, { projection: { name: 1, email: 1, createdAt: 1 } })
        .sort({ createdAt: -1 })
        .limit(5)
        .toArray(),
      Pet.find(),
      Appointment.find(),
      Vaccination.countDocuments(),
      Feedback.find().sort({ createdAt: -1 }).limit(5),
    ]);

  const petNames = new Map(pets.map((p) => [String(p._id), p.name]));

  const statusCount = (status: string) =>
    appointments.filter((a) => a.status === status).length;

  const recent = [...appointments]
    .sort((a, b) => {
      const aTime = `${a.appointmentDate}T${a.timeSlot}`;
      const bTime = `${b.appointmentDate}T${b.timeSlot}`;
      return bTime.localeCompare(aTime);
    })
    .slice(0, 5);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Admin overview"
        description="Everything happening across PawCare at a glance."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Registered users" value={userCount} tone="pink" />
        <StatCard icon={PawPrint} label="Pet profiles" value={pets.length} tone="sky" />
        <StatCard
          icon={CalendarDays}
          label="Total appointments"
          value={appointments.length}
          tone="plain"
        />
        <StatCard
          icon={Syringe}
          label="Vaccination records"
          value={vaccinationCount}
          tone="burgundy"
        />
      </div>

      <p className="text-sm text-muted-foreground">
        Want charts and revenue trends? Open the{" "}
        <Link href="/admin/analytics" className="font-semibold text-burgundy hover:underline">
          analytics dashboard
        </Link>
        .
      </p>

      <div className="flex flex-wrap gap-2">
        <Badge variant="warning">Pending · {statusCount("pending")}</Badge>
        <Badge variant="default">Confirmed · {statusCount("confirmed")}</Badge>
        <Badge variant="secondary">In progress · {statusCount("in_progress")}</Badge>
        <Badge variant="success">Completed · {statusCount("completed")}</Badge>
        <Badge variant="destructive">Cancelled · {statusCount("cancelled")}</Badge>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Latest appointments</CardTitle>
          <CalendarCheck2 className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent className="space-y-3">
          {recent.length === 0 ? (
            <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
              No appointments have been booked yet.
            </p>
          ) : (
            recent.map((a) => (
              <div
                key={String(a._id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {petNames.get(String(a.petId)) ?? "Pet"} · {a.serviceName}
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
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Newest members</CardTitle>
          <UserPlus className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent className="space-y-3">
          {newestUsers.length === 0 ? (
            <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
              No members have signed up yet.
            </p>
          ) : (
            newestUsers.map((member) => (
              <div
                key={String(member._id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {member.name || "PawCare member"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {member.createdAt
                    ? formatDate(new Date(member.createdAt).toISOString().slice(0, 10))
                    : "—"}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Latest feedback</CardTitle>
          <MessageSquareHeart className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent className="space-y-3">
          {feedbacks.length === 0 ? (
            <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
              No feedback has been submitted yet.
            </p>
          ) : (
            feedbacks.map((feedback) => (
              <div
                key={String(feedback._id)}
                className="rounded-xl border border-border px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold text-foreground">
                    {feedback.ownerName || "Pet parent"}
                    {feedback.doctorName ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        on {feedback.doctorName}
                      </span>
                    ) : null}
                  </p>
                  <span className="flex items-center gap-1 text-sm font-bold text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {feedback.rating}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {feedback.message}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
