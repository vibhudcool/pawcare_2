import { HeartHandshake } from "lucide-react";
import type { Metadata } from "next";

import { DiaryCard } from "@/components/diary/diary-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { diaryStats, listDiaryEntries } from "@/services/diary.service";

export const metadata: Metadata = { title: "Partner's diary" };
export const dynamic = "force-dynamic";

export default async function PartnerDiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { user, room, partner } = await requireCouple();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [result, myStats] = await Promise.all([
    listDiaryEntries(room, user.id, { scope: "partner", page, pageSize: 9 }),
    diaryStats(room, user.id),
  ]);

  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Partner's diary"
        title={`${partnerName}'s shared pages`}
        description="Only the pages they chose to share appear here. Their private writing is theirs alone — you will never see it, and neither will an admin."
        actions={<Badge variant="lavender" className="gap-1"><HeartHandshake className="size-3" /> {result.total} shared pages</Badge>}
      />

      {result.items.length === 0 ? (
        <EmptyState
          icon={HeartHandshake}
          title={`${partnerName} hasn't shared a page yet`}
          description="When they publish something as shared, it will appear here with space for your reactions and comments."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((entry) => (
            <DiaryCard key={entry._id} entry={entry} authorName={partnerName} showAuthor href={`/diary/${entry._id}`} />
          ))}
        </div>
      )}

      <p className="text-center text-[11.5px] text-muted">
        Your private pages: {myStats.mine - myStats.sharedMine} · Only you can read them.
      </p>
    </div>
  );
}
