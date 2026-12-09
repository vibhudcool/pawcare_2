import { redirect } from "next/navigation";
import { Adoption } from "@/models/adoption.model";
import { requireAdminUser } from "@/lib/roles";
import { toAdoptionDTO } from "@/lib/mappers";
import { AdoptionClient } from "@/components/community/adoption-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Adoption · Admin" };

export default async function AdminAdoptionPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const listings = await Adoption.find().sort({ createdAt: -1 }).limit(100);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Adoption listings"
        description="Publish listings, take inquiries and mark pets as adopted."
      />
      <AdoptionClient
        listings={listings.map((listing) => toAdoptionDTO(listing))}
        canManage
        isAdmin
      />
    </div>
  );
}
