import { HeartHandshake, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { LetterComposer } from "@/components/letters/letter-composer";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { OPEN_WHEN_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { listOpenWhenLetters } from "@/services/letters.service";

export const metadata: Metadata = { title: "Open when" };
export const dynamic = "force-dynamic";

export default async function OpenWhenPage() {
  const { user, room, partner } = await requireCouple();
  const letters = await listOpenWhenLetters(room, user.id);
  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "your partner");

  const grouped = new Map<string, typeof letters>();
  for (const letter of letters) {
    const key = letter.openWhenCategory ?? "custom";
    grouped.set(key, [...(grouped.get(key) ?? []), letter]);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Open when"
        title="A shelf of small rescues"
        description={`Letters from ${partnerName} filed under the feeling they were written for — for the nights that need a specific kind of comfort.`}
        actions={<LetterComposer mode="open-when" partnerName={partnerName} />}
      />

      {letters.length === 0 ? (
        <EmptyState
          icon={HeartHandshake}
          title="The shelf is empty"
          description={`Write a letter for ${partnerName} labelled “open when you miss me” or “open when you can't sleep”. It will be there on the exact night they need it.`}
          action={<LetterComposer mode="open-when" partnerName={partnerName} />}
        />
      ) : (
        <div className="space-y-6">
          {[...grouped.entries()].map(([category, items]) => {
            const meta = OPEN_WHEN_LABELS[category] ?? { label: category, emoji: "💌" };
            return (
              <section key={category} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg" aria-hidden="true">
                    {meta.emoji}
                  </span>
                  <h2 className="display text-base font-semibold text-ink">Open when you {meta.label.toLowerCase()}</h2>
                  <Badge variant="outline">{items.length}</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((letter) => (
                    <Link
                      key={letter.id}
                      href={`/letters/${letter.id}`}
                      className="surface-card group flex flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-lift"
                    >
                      <div>
                        <p className="display text-[15px] font-semibold leading-snug text-ink">{letter.title}</p>
                        <p className="mt-1 text-[11.5px] text-muted">Written {formatDate(letter.createdAt)}</p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-deeprose dark:text-rose-200">
                        {letter.opened ? "Read again" : "Open it"} <Plus className="size-3 rotate-45" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
