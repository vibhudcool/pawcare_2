import { PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DiaryComposer } from "@/components/diary/diary-composer";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";

export const metadata: Metadata = { title: "Write a new page" };
export const dynamic = "force-dynamic";

export default async function NewDiaryPage() {
  const { room, profile, partner } = await requireCouple();
  const timezone = room.timezone || profile.timezone;
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="New page"
        title="What do you want to remember?"
        description={`Today is ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: timezone })}.`}
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href="/diary">Back to diary</Link>
          </Button>
        }
      />
      <div className="surface-card p-4 sm:p-6">
        <DiaryComposer partnerName={partnerName} timezone={timezone} />
      </div>
      <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-muted">
        <PenLine className="size-3.5" /> Your words are stored on our servers — not end-to-end encrypted yet. See the privacy page.
      </p>
    </div>
  );
}
