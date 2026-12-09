import { redirect } from "next/navigation";
import { Appointment } from "@/models/appointment.model";
import { GroomingRecord } from "@/models/grooming-record.model";
import { Pet } from "@/models/pet.model";
import { requireGroomerUser, findGroomerByEmail } from "@/lib/roles";
import { toGroomingRecordDTO } from "@/lib/mappers";
import { GroomingClient } from "@/components/dashboard/grooming-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Grooming records · Groomer" };

export default async function GroomerGroomingPage() {
  const groomer = await requireGroomerUser();
  if (!groomer) redirect("/dashboard");

  const profile = await findGroomerByEmail(groomer.user.email);
  const [records, appointments] = await Promise.all([
    profile
      ? GroomingRecord.find({ groomerId: String(profile._id) }).sort({
          serviceDate: -1,
        })
      : Promise.resolve([]),
    profile
      ? Appointment.find({ groomerId: String(profile._id) })
      : Promise.resolve([]),
  ]);

  const petIds = [
    ...new Set([
      ...records.map((record) => String(record.petId)),
      ...appointments.map((item) => String(item.petId)),
    ]),
  ];
  const pets = await Pet.find({ _id: { $in: petIds } }).sort({ name: 1 });
  const petNames = new Map(pets.map((pet) => [String(pet._id), pet.name]));

  return (
    <div className="space-y-7">
      <PageHeader
        title="Grooming records"
        description="Write up each visit — add notes and before / after photos for the owner."
      />
      <GroomingClient
        records={records.map((record) =>
          toGroomingRecordDTO(record, petNames.get(String(record.petId)))
        )}
        pets={pets.map((pet) => ({ id: String(pet._id), name: pet.name }))}
        canEdit
        isOwner={false}
      />
    </div>
  );
}
