import { redirect } from "next/navigation";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { getDatabase } from "@/lib/db";
import { requireVetUser } from "@/lib/roles";
import { expireUnconfirmedAppointments } from "@/lib/expiry";
import { toAppointmentDTO } from "@/lib/mappers";
import { VetAppointmentsClient } from "@/components/vet/vet-appointments-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "My appointments · Vet" };

export default async function VetAppointmentsPage() {
  const vet = await requireVetUser();
  if (!vet) redirect("/dashboard");
  if (!vet.doctor) redirect("/vet");

  const db = await getDatabase();

  await expireUnconfirmedAppointments();

  const [appointments, pets, users] = await Promise.all([
    Appointment.find({ doctorId: String(vet.doctor!._id) }).sort({
      appointmentDate: -1,
    }),
    Pet.find(),
    db
      .collection("user")
      .find({}, { projection: { email: 1, name: 1 } })
      .toArray(),
  ]);

  const petNames = new Map(pets.map((pet) => [String(pet._id), pet.name]));
  const ownerNames = new Map(users.map((user) => [String(user._id), user.name]));

  const rows = appointments.map((appointment) =>
    toAppointmentDTO(appointment, petNames.get(String(appointment.petId)))
  );

  return (
    <VetAppointmentsClient
      appointments={rows}
      ownerNames={Object.fromEntries(ownerNames)}
    />
  );
}
