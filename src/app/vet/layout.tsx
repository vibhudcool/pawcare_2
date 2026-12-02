import { redirect } from "next/navigation";
import { requireVetUser } from "@/lib/roles";
import { VetShell } from "@/components/vet/vet-shell";

export const dynamic = "force-dynamic";

export const metadata = { title: "Veterinarian portal" };

export default async function VetLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const vet = await requireVetUser();

  if (!vet) redirect("/dashboard");

  return (
    <VetShell
      user={{
        name: vet.user.name ?? "Doctor",
        email: vet.user.email,
        image: vet.user.image ?? "",
      }}
      doctor={
        vet.doctor
          ? {
              name: vet.doctor.name,
              qualification: vet.doctor.qualification,
              specialty: vet.doctor.specialty,
            }
          : null
      }
    >
      {children}
    </VetShell>
  );
}
