import { redirect } from "next/navigation";
import { LostFound } from "@/models/lost-found.model";
import { requireUser } from "@/lib/session";
import { toLostFoundDTO } from "@/lib/mappers";
import { LostFoundClient } from "@/components/community/lost-found-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export const metadata = { title: "Lost & Found" };

export default async function DashboardLostFoundPage() {
  const user = await requireUser();
  if (!user) redirect("/login");

  const mine = await LostFound.find({ reporterId: user.id }).sort({
    createdAt: -1,
  });
  const others = await LostFound.find({
    reporterId: { $ne: user.id },
    status: { $ne: "resolved" },
  })
    .sort({ createdAt: -1 })
    .limit(40);

  const reports = [...mine, ...others].map((report) => toLostFoundDTO(report));

  return (
    <div className="space-y-7">
      <PageHeader
        title="Lost & Found"
        description="Your reports, plus what the community has spotted nearby."
      />
      <LostFoundClient reports={reports} canManage />
    </div>
  );
}
