import { redirect } from "next/navigation";
import {
  CalendarCheck2,
  CalendarDays,
  Clock,
  IndianRupee,
  PawPrint,
  Scissors,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { requireAdminUser } from "@/lib/roles";
import { getAnalytics } from "@/lib/analytics";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, DonutChart, LineChart } from "@/components/shared/charts";

export const dynamic = "force-dynamic";

export const metadata = { title: "Analytics · Admin" };

const DONUT_COLORS = ["#4B1029", "#A5CBE8", "#ECA4C5", "#8C857E", "#C9BFAE"];

export default async function AdminAnalyticsPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const analytics = await getAnalytics();

  return (
    <div className="space-y-7">
      <PageHeader
        title="Analytics"
        description="Real numbers, straight from the PawCare database."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Registered users" value={analytics.totals.users} tone="pink" />
        <StatCard icon={PawPrint} label="Registered pets" value={analytics.totals.pets} tone="sky" />
        <StatCard icon={CalendarDays} label="Total appointments" value={analytics.totals.appointments} tone="plain" />
        <StatCard
          icon={IndianRupee}
          label="Revenue collected"
          value={`₹${analytics.revenue.toLocaleString("en-IN")}`}
          tone="burgundy"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Clock} label="Pending" value={analytics.appointments.pending} tone="plain" />
        <StatCard icon={CalendarCheck2} label="Completed" value={analytics.appointments.completed} tone="sky" />
        <StatCard
          icon={TrendingUp}
          label="In progress"
          value={analytics.appointments.inProgress}
          tone="pink"
        />
        <StatCard
          icon={XCircle}
          label="Cancelled"
          value={analytics.appointments.cancelled}
          tone="burgundy"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart
              points={analytics.monthly.map((item) => ({
                label: item.month,
                value: item.bookings,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart
              points={analytics.monthly.map((item) => ({
                label: item.month,
                value: item.revenue,
              }))}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Most popular services</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.popularServices.length === 0 ? (
              <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
                No bookings yet.
              </p>
            ) : (
              <BarChart
                data={analytics.popularServices.map((item) => ({
                  label: item.name,
                  value: item.count,
                }))}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appointment status</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={[
                { label: "Pending", value: analytics.appointments.pending, color: DONUT_COLORS[3] },
                { label: "Confirmed", value: analytics.appointments.confirmed, color: DONUT_COLORS[1] },
                { label: "In progress", value: analytics.appointments.inProgress, color: DONUT_COLORS[2] },
                { label: "Completed", value: analytics.appointments.completed, color: DONUT_COLORS[0] },
                { label: "Cancelled", value: analytics.appointments.cancelled, color: "#8C857E" },
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Scissors} label="Groomers" value={analytics.totals.groomers} tone="sky" />
        <StatCard icon={PawPrint} label="Adoption listings" value={analytics.totals.adoptionListings} tone="pink" />
        <StatCard icon={Users} label="Lost & found reports" value={analytics.totals.lostReports} tone="plain" />
      </div>
    </div>
  );
}
