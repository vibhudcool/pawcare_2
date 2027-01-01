import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DiaryComposer } from "@/components/diary/diary-composer";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { getEntryForViewer } from "@/services/diary.service";

export const metadata: Metadata = { title: "Edit page" };
export const dynamic = "force-dynamic";

export default async function EditDiaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, room, profile, partner } = await requireCouple();
  const entry = await getEntryForViewer(id, room, user.id);
  if (!entry) notFound();
  if (entry.authorId !== user.id) redirect(`/diary/${id}`);

  const timezone = room.timezone || profile.timezone;
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Editing"
        title={entry.title || "Untitled page"}
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href={`/diary/${entry._id}`}>
              <ArrowLeft className="size-4" /> Back
            </Link>
          </Button>
        }
      />
      <div className="surface-card p-4 sm:p-6">
        <DiaryComposer
          partnerName={partnerName}
          timezone={timezone}
          entry={{
            id: entry._id,
            title: entry.title,
            content: entry.content,
            mood: entry.mood ?? null,
            tags: entry.tags,
            visibility: entry.visibility,
            status: entry.status,
            attachments: entry.attachments,
          }}
        />
      </div>
    </div>
  );
}
