import { redirect } from "next/navigation";
import { Service } from "@/models/service.model";
import { requireAdminUser } from "@/lib/roles";
import { toServiceDTO } from "@/lib/services";
import { AdminServicesClient } from "@/components/admin/admin-services-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Services & Pricing · Admin" };

export default async function AdminServicesPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const services = await Service.find().sort({ sortOrder: 1, name: 1 });

  return (
    <div className="space-y-7">
      <PageHeader
        title="Services & pricing"
        description="Create services, set prices and control what appears in booking."
      />
      <AdminServicesClient services={services.map(toServiceDTO)} />
    </div>
  );
}
