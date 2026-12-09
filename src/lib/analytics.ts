import { getDatabase } from "@/lib/db";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Groomer } from "@/models/groomer.model";
import { Adoption } from "@/models/adoption.model";
import { LostFound } from "@/models/lost-found.model";

export interface Analytics {
  totals: {
    users: number;
    pets: number;
    appointments: number;
    groomers: number;
    adoptionListings: number;
    lostReports: number;
  };
  appointments: {
    pending: number;
    confirmed: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };
  revenue: number;
  popularServices: { name: string; count: number }[];
  monthly: { month: string; bookings: number; revenue: number }[];
}

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Build the admin dashboard statistics straight from the database. */
export async function getAnalytics(): Promise<Analytics> {
  const db = await getDatabase();

  const [
    userCount,
    pets,
    groomers,
    adoptionListings,
    lostReports,
    appointments,
  ] = await Promise.all([
    db.collection("user").countDocuments(),
    Pet.countDocuments(),
    Groomer.countDocuments(),
    Adoption.countDocuments(),
    LostFound.countDocuments(),
    Appointment.find({}).lean(),
  ]);

  const statusCounts = {
    pending: 0,
    confirmed: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
  };

  const serviceCounts = new Map<string, number>();
  const monthlyMap = new Map<string, { bookings: number; revenue: number }>();

  // Last six calendar months, oldest first.
  const now = new Date();
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push(key);
    monthlyMap.set(key, { bookings: 0, revenue: 0 });
  }

  let revenue = 0;

  for (const appointment of appointments) {
    const status = appointment.status as keyof typeof statusCounts;
    if (status in statusCounts) statusCounts[status] += 1;

    const name = String(appointment.serviceName ?? "Unknown");
    serviceCounts.set(name, (serviceCounts.get(name) ?? 0) + 1);

    if (appointment.paymentStatus === "paid" && appointment.amount) {
      revenue += Number(appointment.amount);
    }

    const created = appointment.createdAt
      ? new Date(appointment.createdAt)
      : null;
    const key = created
      ? `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}`
      : null;
    if (key && monthlyMap.has(key)) {
      const bucket = monthlyMap.get(key)!;
      bucket.bookings += 1;
      if (appointment.paymentStatus === "paid" && appointment.amount) {
        bucket.revenue += Number(appointment.amount);
      }
    }
  }

  const popularServices = [...serviceCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totals: {
      users: userCount,
      pets,
      appointments: appointments.length,
      groomers,
      adoptionListings,
      lostReports,
    },
    appointments: statusCounts,
    revenue,
    popularServices,
    monthly: months.map((key) => {
      const [year, month] = key.split("-").map(Number);
      return {
        month: `${MONTH_LABELS[month - 1]} ${String(year).slice(2)}`,
        ...(monthlyMap.get(key) ?? { bookings: 0, revenue: 0 }),
      };
    }),
  };
}
