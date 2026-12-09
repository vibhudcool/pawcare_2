import { redirect } from "next/navigation";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Groomer } from "@/models/groomer.model";
import { requireAdminUser } from "@/lib/roles";
import { ensureDoctorsSeeded } from "@/lib/doctors";
import { expireUnconfirmedAppointments } from "@/lib/expiry";
import { getDatabase } from "@/lib/db";
import { toAppointmentDTO, toGroomerDTO } from "@/lib/mappers";
import { AdminAppointmentsClient } from "@/components/admin/admin-appointments-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Appointments · Admin" };

export default async function AdminAppointmentsPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const db = await getDatabase();

  await ensureDoctorsSeeded();
  await expireUnconfirmedAppointments();

  const [appointments, pets, users, groomers] = await Promise.all([
    Appointment.find().sort({ createdAt: -1 }),
    Pet.find(),
    db
      .collection("user")
      .find({}, { projection: { email: 1, name: 1 } })
      .toArray(),
    Groomer.find({ active: true }).sort({ name: 1 }),
  ]);

  const petNames = new Map(pets.map((p) => [String(p._id), p.name]));
  const userEmails = new Map(users.map((u) => [String(u._id), u.email]));

  const rows = appointments.map((a) => ({
    ...toAppointmentDTO(a, petNames.get(String(a.petId))),
    ownerEmail: userEmails.get(String(a.ownerId)) ?? "—",
  }));

  return (
    <AdminAppointmentsClient
      rows={rows}
      groomers={groomers.map((groomer) => toGroomerDTO(groomer))}
    />
  );
}
