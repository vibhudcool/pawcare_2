import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Appointment } from "@/models/appointment.model";
import { Vaccination } from "@/models/vaccination.model";
import { HealthRecord } from "@/models/health-record.model";
import { Measurement } from "@/models/measurement.model";
import { GroomingRecord } from "@/models/grooming-record.model";
import { Pet } from "@/models/pet.model";
import { requirePetAccess } from "@/lib/access";
import { requireUser } from "@/lib/session";
import {
  toAppointmentDTO,
  toGroomingRecordDTO,
  toHealthRecordDTO,
  toMeasurementDTO,
  toVaccinationDTO,
} from "@/lib/mappers";
import { PetDetailTabs } from "@/components/dashboard/pet-detail-tabs";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pet details" };

export default async function PetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) redirect("/login");

  const access = await requirePetAccess(id);
  if (!access) notFound();

  const { pet, role, canEditHealth } = access;
  const petId = String(pet._id);
  const isOwner = role === "user" || role === "admin";

  const [appointments, vaccinations, healthRecords, measurements, grooming] =
    await Promise.all([
      Appointment.find({ petId }).sort({ appointmentDate: -1 }),
      Vaccination.find({ petId, ownerId: String(pet.ownerId) }).sort({
        nextDueDate: 1,
      }),
      HealthRecord.find({ petId }).sort({ recordDate: -1 }),
      Measurement.find({ petId, ownerId: String(pet.ownerId) }).sort({
        measuredDate: 1,
      }),
      GroomingRecord.find({ petId }).sort({ serviceDate: -1 }),
    ]);

  // Pets the current user may attach a grooming record to.
  const groomingPets =
    role === "user" || role === "admin"
      ? await Pet.find({ ownerId: String(pet.ownerId) })
      : await Pet.find({ _id: { $in: appointments.map((a) => a.petId) } });

  return (
    <div className="space-y-7">
      <PetDetailTabs
        pet={{
          id: petId,
          name: pet.name,
          type: pet.type,
          breed: pet.breed,
          age: pet.age,
          gender: pet.gender,
          weight: pet.weight,
          image: pet.image,
          createdAt: pet.createdAt.toISOString(),
        }}
        role={role}
        canEditHealth={canEditHealth}
        isOwner={isOwner}
        appointments={appointments.map((a) => toAppointmentDTO(a, pet.name))}
        vaccinations={vaccinations.map((v) => toVaccinationDTO(v, pet.name))}
        healthRecords={healthRecords.map((record) =>
          toHealthRecordDTO(record, pet.name)
        )}
        measurements={measurements.map((m) => toMeasurementDTO(m))}
        groomingRecords={grooming.map((record) =>
          toGroomingRecordDTO(record, pet.name)
        )}
        groomingPets={groomingPets.map((p) => ({
          id: String(p._id),
          name: p.name,
        }))}
      />
    </div>
  );
}
