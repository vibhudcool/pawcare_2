import Link from "next/link";
import { Adoption } from "@/models/adoption.model";
import { getSession } from "@/lib/session";
import { toAdoptionDTO } from "@/lib/mappers";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { SiteFooter } from "@/components/layout/site-footer";
import { AdoptionClient } from "@/components/community/adoption-client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Adopt a Pet" };

export default async function AdoptionPage() {
  const session = await getSession();
  const listings = await Adoption.find({ status: "available" })
    .sort({ createdAt: -1 })
    .limit(60);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNavbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <PageHeader
          title="Adopt a pet"
          description="Every pet here is looking for a loving home. Send an inquiry and their guardian will reach out."
        >
          {session?.user ? undefined : (
            <Button asChild variant="outline">
              <Link href="/login">Sign in to list a pet</Link>
            </Button>
          )}
        </PageHeader>

        <AdoptionClient
          listings={listings.map((listing) => toAdoptionDTO(listing))}
          canManage={Boolean(session?.user)}
          isAdmin={false}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
