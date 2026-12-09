import { redirect } from "next/navigation";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { requireUser } from "@/lib/session";
import { listDoctorsWithStats } from "@/lib/doctors";
import { toAppointmentDTO } from "@/lib/mappers";
import { ConsultationClient } from "@/components/dashboard/consultation-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Online Consultations" };

export default async function ConsultationsPage() {
  const user = await requireUser();
  if (!user) redirect("/login");

  const [appointments, pets, doctors] = await Promise.all([
    Appointment.find({ ownerId: user.id, mode: "video" }).sort({
      createdAt: -1,
    }),
    Pet.find({ ownerId: user.id }).sort({ name: 1 }),
    listDoctorsWithStats({}),
  ]);

  const petNames = new Map(pets.map((pet) => [String(pet._id), pet.name]));

  return (
    <ConsultationClient
      consultations={appointments.map((appointment) =>
        toAppointmentDTO(appointment, petNames.get(String(appointment.petId)))
      )}
      pets={pets.map((pet) => ({ id: String(pet._id), name: pet.name }))}
      doctors={doctors}
    />
  );
}
