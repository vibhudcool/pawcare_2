import { Appointment } from "@/models/appointment.model";
import { Doctor } from "@/models/doctor.model";
import { Feedback } from "@/models/feedback.model";
import { Groomer } from "@/models/groomer.model";
import { Pet } from "@/models/pet.model";
import { Service } from "@/models/service.model";
import { getDatabase } from "@/lib/db";

export type SiteStats = {
  owners: number;
  pets: number;
  appointments: number;
  completed: number;
  services: number;
  vets: number;
  groomers: number;
  reviewCount: number;
  rating: number;
  /** A few of the most recent bookings — shown as a live activity strip. */
  recent: {
    id: string;
    petName: string;
    serviceName: string;
    status: string;
    date: string;
  }[];
};

/**
 * Real numbers for the public landing page — everything is read from MongoDB
 * at request time, so the page never shows a made-up statistic.
 */
export async function getSiteStats(): Promise<SiteStats> {
  const empty: SiteStats = {
    owners: 0,
    pets: 0,
    appointments: 0,
    completed: 0,
    services: 0,
    vets: 0,
    groomers: 0,
    reviewCount: 0,
    rating: 0,
    recent: [],
  };

  try {
    const db = await getDatabase();
    const [owners, pets, appointments, completed, services, vets, groomers, feedback, recent] =
      await Promise.all([
        db.collection("user").countDocuments(),
        Pet.countDocuments(),
        Appointment.countDocuments(),
        Appointment.countDocuments({ status: "completed" }),
        Service.countDocuments({ active: true }),
        Doctor.countDocuments(),
        Groomer.countDocuments({ active: true }),
        Feedback.aggregate<{ avg: number; count: number }>([
          { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
        ]),
        Appointment.find()
          .sort({ createdAt: -1 })
          .limit(4)
          .select("petId serviceName status appointmentDate")
          .lean<RecentRow[]>(),
      ]);

    type RecentRow = {
      _id: unknown;
      petId: string;
      serviceName: string;
      status: string;
      appointmentDate: string;
    };

    const petIds = [...new Set(recent.map((row) => String(row.petId)))];
    const petDocs: { _id: unknown; name: string }[] = petIds.length
      ? await Pet.find({ _id: { $in: petIds } }).select("name").lean()
      : [];
    const petNames = new Map(petDocs.map((pet) => [String(pet._id), pet.name]));

    const agg = feedback[0];
    return {
      owners,
      pets,
      appointments,
      completed,
      services,
      vets,
      groomers,
      reviewCount: agg?.count ?? 0,
      rating: agg?.avg ? Math.round(agg.avg * 10) / 10 : 0,
      recent: recent.map((row) => ({
        id: String(row._id),
        petName: petNames.get(String(row.petId)) ?? "Pet",
        serviceName: row.serviceName,
        status: row.status,
        date: row.appointmentDate,
      })),
    };
  } catch {
    // The landing page should still render if the database is unreachable.
    return empty;
  }
}
