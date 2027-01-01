import { ListChecks, Sparkles, Target, Trophy } from "lucide-react";
import type { Metadata } from "next";

import { BucketForm } from "@/components/engagement/bucket-form";
import { BucketItem } from "@/components/engagement/bucket-item";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BUCKET_CATEGORY_LABELS } from "@/lib/constants";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { bucketProgress, listBucketItems } from "@/services/bucket.service";

export const metadata: Metadata = { title: "Bucket list" };
export const dynamic = "force-dynamic";

export default async function BucketListPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; filter?: string }>;
}) {
  const { user, room, profile, partner } = await requireCouple();
  const params = await searchParams;
  const items = await listBucketItems(room);
  const progress = bucketProgress(items);

  const names: Record<string, string> = {
    [user.id]: "you",
    [partner.user.id]: partner.profile?.fullName ?? partner.user.name,
  };

  const filtered = items
    .filter((item) => (params.category ? item.category === params.category : true))
    .filter((item) => (params.filter === "done" ? item.completed : params.filter === "open" ? !item.completed : true))
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  const categoryCounts = Object.keys(BUCKET_CATEGORY_LABELS).map((key) => ({
    key,
    total: items.filter((item) => item.category === key).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Bucket list"
        title="Things we keep promising each other"
        description={`Written by ${displayName(profile, "you")} and ${displayName(partner.profile ?? { fullName: partner.user.name }, "your partner")}. Tick them off as you live them.`}
        actions={<BucketForm />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Dreams listed" value={progress.total} icon={ListChecks} hint="Everything on the list" />
        <StatCard label="Lived" value={progress.completed} icon={Trophy} accent="emerald" hint="Ticked off together" />
        <StatCard label="Still waiting" value={progress.total - progress.completed} icon={Target} accent="amber" hint="Plans in progress" />
        <StatCard label="Completion" value={`${progress.percent}%`} icon={Sparkles} accent="lavender" hint="Progress on the list" />
      </div>

      <div className="surface-card p-4">
        <Progress value={progress.percent} />
        <p className="mt-2 text-[11.5px] text-muted">
          {progress.completed} of {progress.total} dreams lived. {progress.total === 0 ? "Add the first one." : "Keep going."}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <a
          href="/bucket-list"
          className={`rounded-full border px-3 py-1.5 text-[12px] ${!params.category && !params.filter ? "border-transparent bg-deeprose text-white" : "border-[var(--line)] text-muted"}`}
        >
          All
        </a>
        <a
          href="/bucket-list?filter=open"
          className={`rounded-full border px-3 py-1.5 text-[12px] ${params.filter === "open" ? "border-transparent bg-deeprose text-white" : "border-[var(--line)] text-muted"}`}
        >
          Still waiting
        </a>
        <a
          href="/bucket-list?filter=done"
          className={`rounded-full border px-3 py-1.5 text-[12px] ${params.filter === "done" ? "border-transparent bg-deeprose text-white" : "border-[var(--line)] text-muted"}`}
        >
          Lived
        </a>
        {categoryCounts
          .filter((entry) => entry.total > 0)
          .map((entry) => {
            const meta = BUCKET_CATEGORY_LABELS[entry.key];
            return (
              <a
                key={entry.key}
                href={`/bucket-list?category=${entry.key}`}
                className={`rounded-full border px-3 py-1.5 text-[12px] ${params.category === entry.key ? "border-transparent bg-deeprose text-white" : "border-[var(--line)] text-muted"}`}
              >
                {meta.emoji} {meta.label} <span className="opacity-60">{entry.total}</span>
              </a>
            );
          })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Nothing here yet"
          description="A list of dreams is a love letter to the future. Start with something small and specific."
          action={<BucketForm />}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((item) => (
            <BucketItem
              key={item._id}
              item={{
                id: item._id,
                title: item.title,
                description: item.description ?? null,
                category: item.category,
                priority: item.priority,
                targetDate: item.targetDate ? new Date(item.targetDate).toISOString() : null,
                completed: item.completed,
                completedByName: item.completedBy ? names[item.completedBy] ?? null : null,
              }}
              ownerName={names[item.createdBy] ?? "someone"}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {Object.entries(BUCKET_CATEGORY_LABELS).map(([key, meta]) => (
          <Badge key={key} variant="outline">
            {meta.emoji} {meta.label}
          </Badge>
        ))}
      </div>
    </div>
  );
}
