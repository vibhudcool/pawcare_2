import { redirect } from "next/navigation";
import { requireVetUser, isAdminEmail } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { VetShell } from "@/components/vet/vet-shell";

export const dynamic = "force-dynamic";

export const metadata = { title: "Veterinarian portal" };

export default async function VetLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const vet = await requireVetUser();

  // Vet session (or an owner without VET_EMAILS configured) goes to the
  // owner dashboard. An admin has their own portal, so never send them here.
  if (!vet) {
    if (session?.user && isAdminEmail(session.user.email)) redirect("/admin");
    redirect("/dashboard");
  }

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
