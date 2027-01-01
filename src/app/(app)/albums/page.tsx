import { Images, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AlbumDialog } from "@/components/memories/album-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { requireCouple } from "@/lib/session";
import { listAlbums } from "@/services/memories.service";

export const metadata: Metadata = { title: "Albums" };
export const dynamic = "force-dynamic";

export default async function AlbumsPage() {
  const { room } = await requireCouple();
  const albums = await listAlbums(room);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Albums"
        title="Little collections"
        description="Group memories into albums — a trip, a season, a year of firsts."
        actions={<AlbumDialog trigger={<span className="inline-flex items-center gap-2 rounded-full bg-deeprose px-5 py-2.5 text-sm font-medium text-white"><Plus className="size-4" /> New album</span>} />}
      />

      {albums.length === 0 ? (
        <EmptyState
          icon={Images}
          title="No albums yet"
          description="Albums are just a gentler way to find things later: “Goa 2026”, “Our first flat”, “Sundays”."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => (
            <Link
              key={album._id}
              href={`/albums/${album._id}`}
              className="surface-card group overflow-hidden transition-all hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-lift"
            >
              <div className="aspect-[16/10] overflow-hidden bg-gradient-to-br from-rose-100 to-lavender-100 dark:from-rose-300/10 dark:to-lavender-300/10">
                {album.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={album.coverUrl} alt={album.title} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  <span className="flex size-full items-center justify-center text-3xl">📷</span>
                )}
              </div>
              <div className="p-4">
                <h3 className="display text-base font-semibold text-ink">{album.title}</h3>
                {album.description && <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted">{album.description}</p>}
                <Badge variant="outline" className="mt-2">
                  {album.memoryCount} memor{album.memoryCount === 1 ? "y" : "ies"}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
