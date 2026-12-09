import { redirect } from "next/navigation";
import { GroomingRecord } from "@/models/grooming-record.model";
import { Pet } from "@/models/pet.model";
import { requireUser } from "@/lib/session";
import { toGroomingRecordDTO } from "@/lib/mappers";
import { GroomingClient } from "@/components/dashboard/grooming-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Grooming History" };

export default async function GroomingHistoryPage() {
  const user = await requireUser();
  if (!user) redirect("/login");

  const [records, pets] = await Promise.all([
    GroomingRecord.find({ ownerId: user.id }).sort({ serviceDate: -1 }),
    Pet.find({ ownerId: user.id }).sort({ name: 1 }),
  ]);

  const petNames = new Map(pets.map((pet) => [String(pet._id), pet.name]));

  return (
    <div className="space-y-7">
      <PageHeader
        title="Grooming history"
        description="Every visit — before and after photos, notes and your ratings."
      />
      <GroomingClient
        records={records.map((record) =>
          toGroomingRecordDTO(record, petNames.get(String(record.petId)))
        )}
        pets={pets.map((pet) => ({ id: String(pet._id), name: pet.name }))}
        canEdit={false}
        isOwner
      />
    </div>
  );
}
