import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MemoryGallery } from "@/components/memories/memory-gallery";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireCouple } from "@/lib/session";
import { albumWithMemories } from "@/services/memories.service";

export const metadata: Metadata = { title: "Album" };
export const dynamic = "force-dynamic";

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { room } = await requireCouple();
  const data = await albumWithMemories(id, room);
  if (!data) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Album"
        title={data.album.title}
        description={data.album.description ?? undefined}
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href="/albums">
              <ArrowLeft className="size-4" /> All albums
            </Link>
          </Button>
        }
      />
      <MemoryGallery
        memories={data.items.map((memory) => ({
          ...memory,
          date: new Date(memory.date).toISOString(),
          createdAt: new Date(memory.createdAt).toISOString(),
          updatedAt: new Date(memory.updatedAt).toISOString(),
        }))}
      />
    </div>
  );
}
