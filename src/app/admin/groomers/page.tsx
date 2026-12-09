import { redirect } from "next/navigation";
import { Groomer } from "@/models/groomer.model";
import { requireAdminUser } from "@/lib/roles";
import { toGroomerDTO } from "@/lib/mappers";
import { AdminGroomersClient } from "@/components/admin/admin-groomers-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Groomers · Admin" };

export default async function AdminGroomersPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const groomers = await Groomer.find().sort({ name: 1 });

  return (
    <div className="space-y-7">
      <PageHeader
        title="Groomers"
        description="Add groomers, keep their specialties current and assign visits."
      />
      <AdminGroomersClient groomers={groomers.map(toGroomerDTO)} />
    </div>
  );
}
