import { redirect } from "next/navigation";
import { Doctor } from "@/models/doctor.model";
import { requireVetUser } from "@/lib/roles";
import { ensureDoctorSlots } from "@/lib/slots";
import { toSlotDTO } from "@/lib/slots";
import { VetSlotsClient } from "@/components/vet/vet-slots-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Free slots · Vet" };

export default async function VetSlotsPage() {
  const vet = await requireVetUser();
  if (!vet) redirect("/dashboard");
  if (!vet.doctor) redirect("/vet");

  await ensureDoctorSlots(String(vet.doctor._id));

  const doctor = await Doctor.findById(vet.doctor._id);
  const slots = (doctor?.slots ?? [])
    .slice()
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .map(toSlotDTO);

  return <VetSlotsClient slots={slots} />;
}
