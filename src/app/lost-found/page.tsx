import { redirect } from "next/navigation";
import Link from "next/link";
import { LostFound } from "@/models/lost-found.model";
import { getSession } from "@/lib/session";
import { toLostFoundDTO } from "@/lib/mappers";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { SiteFooter } from "@/components/layout/site-footer";
import { LostFoundClient } from "@/components/community/lost-found-client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Lost & Found Pets" };

export default async function LostFoundPage() {
  const session = await getSession();
  const reports = await LostFound.find({ status: { $ne: "resolved" } })
    .sort({ createdAt: -1 })
    .limit(60);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNavbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <PageHeader
          title="Lost & Found"
          description="Report a missing pet or share a found one — the PawCare community helps reunite them with their families."
        >
          {session?.user ? undefined : (
            <Button asChild variant="outline">
              <Link href="/login">Sign in to post a report</Link>
            </Button>
          )}
        </PageHeader>

        <LostFoundClient
          reports={reports.map((report) => toLostFoundDTO(report))}
          canManage={Boolean(session?.user)}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
