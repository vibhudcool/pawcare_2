import { redirect } from "next/navigation";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { getDatabase } from "@/lib/db";
import { requireGroomerUser, findGroomerByEmail } from "@/lib/roles";
import { toAppointmentDTO } from "@/lib/mappers";
import { GroomerAppointmentsClient } from "@/components/groomer/groomer-appointments-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "My appointments · Groomer" };

export default async function GroomerAppointmentsPage() {
  const groomer = await requireGroomerUser();
  if (!groomer) redirect("/dashboard");

  const profile = await findGroomerByEmail(groomer.user.email);

  const appointments = profile
    ? await Appointment.find({ groomerId: String(profile._id) }).sort({
        appointmentDate: -1,
      })
    : [];

  const pets = await Pet.find({
    _id: { $in: appointments.map((a) => a.petId) },
  });
  const petNames = new Map(pets.map((pet) => [String(pet._id), pet.name]));

  const db = await getDatabase();
  const users = await db
    .collection("user")
    .find(
      { _id: { $in: appointments.map((a) => a.ownerId) } },
      { projection: { name: 1 } }
    )
    .toArray();
  const ownerNames: Record<string, string> = {};
  for (const user of users) {
    ownerNames[String(user._id)] = String(user.name ?? "");
  }

  return (
    <GroomerAppointmentsClient
      appointments={appointments.map((appointment) =>
        toAppointmentDTO(appointment, petNames.get(String(appointment.petId)))
      )}
      ownerNames={ownerNames}
    />
  );
}
