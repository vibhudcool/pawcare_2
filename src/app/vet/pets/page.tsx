import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, PawPrint } from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { requireVetUser } from "@/lib/roles";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pet records · Vet" };

export default async function VetPetsPage() {
  const vet = await requireVetUser();
  if (!vet) redirect("/dashboard");
  if (!vet.doctor) redirect("/vet");

  const appointments = await Appointment.find({
    doctorId: String(vet.doctor._id),
  }).sort({ appointmentDate: -1 });

  const petIds = [...new Set(appointments.map((a) => String(a.petId)))];
  const pets = await Pet.find({ _id: { $in: petIds } }).sort({ name: 1 });

  const lastVisit = new Map<string, string>();
  for (const appointment of appointments) {
    const key = String(appointment.petId);
    const value = `${appointment.appointmentDate}`;
    if (!lastVisit.has(key) || value > lastVisit.get(key)!) {
      lastVisit.set(key, value);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Pet records"
        description="Pets booked with you — open one to read their health file and add to it."
      />

      {pets.length === 0 ? (
        <EmptyState
          icon={PawPrint}
          title="No pet records yet"
          description="Book a consultation and the pet's profile appears here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pets.map((pet) => (
            <Card key={String(pet._id)} className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary">
                  {pet.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pet.image}
                      alt={pet.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-xl text-burgundy/40">
                      {pet.name.charAt(0)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{pet.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {pet.breed} · {pet.age}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Badge variant="secondary">
                  Last visit {lastVisit.get(String(pet._id))}
                </Badge>
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/dashboard/pets/${String(pet._id)}`}>
                    Open record
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
