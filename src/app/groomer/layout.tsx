import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { requireGroomerUser, isAdminEmail, isVetEmail } from "@/lib/roles";
import { GroomerShell } from "@/components/groomer/groomer-shell";

export const dynamic = "force-dynamic";

export const metadata = { title: "Groomer portal" };

export default async function GroomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const groomer = await requireGroomerUser();

  if (!groomer) {
    if (session?.user && isAdminEmail(session.user.email)) redirect("/admin");
    if (session?.user && isVetEmail(session.user.email)) redirect("/vet");
    redirect("/dashboard");
  }

  return (
    <GroomerShell
      user={{
        name: groomer.user.name ?? "Groomer",
        email: groomer.user.email,
        image: groomer.user.image ?? "",
      }}
    >
      {children}
    </GroomerShell>
  );
}
