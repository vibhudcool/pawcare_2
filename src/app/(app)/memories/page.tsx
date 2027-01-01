import { Images, Star } from "lucide-react";
import type { Metadata } from "next";

import { MemoryDialog } from "@/components/memories/memory-dialog";
import { MemoryFilterBar, MemoryGallery } from "@/components/memories/memory-gallery";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { MEMORY_CATEGORY_LABELS } from "@/lib/constants";
import { requireCouple } from "@/lib/session";
import { listAlbums, listMemories, memoryStats } from "@/services/memories.service";
import type { MemoryCategory } from "@/types";

export const metadata: Metadata = { title: "Memories" };
export const dynamic = "force-dynamic";

export default async function MemoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; filter?: string; page?: string }>;
}) {
  const { room } = await requireCouple();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [result, stats, albums] = await Promise.all([
    listMemories(room, {
      page,
      pageSize: 24,
      category: (params.category as MemoryCategory) ?? null,
      favoritesOnly: params.filter === "favorites",
    }),
    memoryStats(room),
    listAlbums(room),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Memories"
        title="Your timeline"
        description="Every photo, trip and ordinary evening you decided was worth keeping. Private to your room, served through authenticated routes."
        actions={<MemoryDialog albums={albums.map((album) => ({ id: album._id, title: album.title }))} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Memories" value={stats.total} icon={Images} hint="Kept in your room" />
        <StatCard label="Favourites" value={stats.favorites} icon={Star} accent="amber" hint="The ones you revisit" />
        <StatCard label="With photos" value={stats.withPhotos} icon={Images} accent="lavender" hint="Visual proof of it all" />
        <StatCard
          label="Years covered"
          value={stats.years.length}
          icon={Images}
          accent="emerald"
          hint={stats.years.length > 0 ? stats.years.join(" · ") : "Just getting started"}
        />
      </div>

      <MemoryFilterBar
        categories={Object.entries(MEMORY_CATEGORY_LABELS).map(([value, meta]) => ({
          value,
          label: meta.label,
          emoji: meta.emoji,
        }))}
        activeCategory={params.category ?? null}
        activeFilter={params.filter ?? null}
      />

      <MemoryGallery
        memories={result.items.map((memory) => ({
          ...memory,
          date: new Date(memory.date).toISOString(),
          createdAt: new Date(memory.createdAt).toISOString(),
          updatedAt: new Date(memory.updatedAt).toISOString(),
        }))}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-muted">
        <Badge variant="outline">
          {result.total} memor{result.total === 1 ? "y" : "ies"} · page {result.page} of {result.totalPages}
        </Badge>
        {result.totalPages > 1 && (
          <div className="flex gap-2">
            {result.page > 1 && (
              <a className="font-medium text-deeprose hover:underline dark:text-rose-200" href={`/memories?page=${result.page - 1}`}>
                ← Previous
              </a>
            )}
            {result.page < result.totalPages && (
              <a className="font-medium text-deeprose hover:underline dark:text-rose-200" href={`/memories?page=${result.page + 1}`}>
                Next →
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
