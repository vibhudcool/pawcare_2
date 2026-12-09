import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getRole } from "@/lib/roles";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session?.user) redirect("/login");

  const { user } = session;
  const role = await getRole();

  // Vet and admin accounts get their own portal — the pet-owner dashboard is
  // not shown to them.
  if (role === "admin") redirect("/admin");
  if (role === "vet") redirect("/vet");
  if (role === "groomer") redirect("/groomer");

  return (
    <DashboardShell
      user={{
        name: user.name ?? "",
        email: user.email,
        image: user.image ?? "",
        emailVerified: Boolean(user.emailVerified),
      }}
    >
      {children}
    </DashboardShell>
  );
}
