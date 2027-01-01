import { Mic, Timer, User } from "lucide-react";
import type { Metadata } from "next";

import { VoiceDelete } from "@/components/engagement/voice-delete";
import { VoiceRecorder } from "@/components/engagement/voice-recorder";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import { requireCouple } from "@/lib/session";
import { displayName } from "@/lib/utils";
import { listVoiceMemories, voiceStats } from "@/services/voice.service";

export const metadata: Metadata = { title: "Voice memories" };
export const dynamic = "force-dynamic";

function clock(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default async function VoiceMemoriesPage() {
  const { user, room, profile, partner } = await requireCouple();
  const [voices, stats] = await Promise.all([listVoiceMemories(room), voiceStats(room)]);

  const partnerName = displayName(partner.profile ?? { fullName: partner.user.name }, "Partner");
  const names: Record<string, string> = {
    [user.id]: displayName(profile, "You"),
    [partner.user.id]: partnerName,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Voice memories"
        title="The sound of you"
        description="Recordings age better than photos. A laugh, a goodnight, a song sung badly on purpose — kept privately for your room."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Recordings" value={stats.count} icon={Mic} hint="Saved in your room" />
        <StatCard label="Total length" value={clock(stats.seconds)} icon={Timer} accent="lavender" hint="Minutes of voice" />
        <StatCard
          label="Yours"
          value={voices.filter((voice) => voice.userId === user.id).length}
          icon={User}
          accent="rose"
          hint="Recorded by you"
        />
        <StatCard
          label={`${partnerName}'s`}
          value={voices.filter((voice) => voice.userId !== user.id).length}
          icon={User}
          accent="emerald"
          hint="Recorded by them"
        />
      </div>

      <div className="surface-card p-5">
        <h2 className="display text-base font-semibold text-ink">Add a recording</h2>
        <p className="mb-4 mt-0.5 text-[12px] text-muted">Use your microphone or upload a file. Max 25 MB.</p>
        <VoiceRecorder />
      </div>

      {voices.length === 0 ? (
        <EmptyState
          icon={Mic}
          title="No voice notes yet"
          description="Say something small into your phone. In three years it will be the most valuable file you own."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {voices.map((voice) => (
            <article key={voice._id} className="surface-card space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="display truncate text-[14.5px] font-semibold text-ink">{voice.title}</p>
                  <p className="text-[11px] text-muted">
                    {names[voice.userId] ?? "Someone"} · {formatDate(voice.createdAt)} · {clock(voice.duration)}
                  </p>
                </div>
                {voice.userId === user.id && <VoiceDelete id={voice._id} />}
              </div>
              <audio src={voice.url} controls preload="none" className="w-full" />
              <Badge variant="outline">Private to your room</Badge>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
