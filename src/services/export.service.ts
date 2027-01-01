import { COLLECTIONS, repo } from "@/lib/db";
import { getCoupleContext } from "@/lib/session";
import type {
  CoupleRoom,
  DiaryComment,
  DiaryEntry,
  DiaryReaction,
  LoveLetter,
  Memory,
  MoodEntry,
  UserProfile,
} from "@/types";

/**
 * Personal data export. Contains only the requesting member's own content plus
 * the shared content they are already entitled to see — never their partner's
 * private entries.
 */
export async function exportAccountData(userId: string) {
  const profile = await repo<UserProfile>(COLLECTIONS.userProfile).findOne({ userId });
  const entries = await repo<DiaryEntry>(COLLECTIONS.diaryEntry).find({ authorId: userId });
  const comments = await repo<DiaryComment>(COLLECTIONS.diaryComment).find({ userId });
  const reactions = await repo<DiaryReaction>(COLLECTIONS.diaryReaction).find({ userId });
  const memories = await repo<Memory>(COLLECTIONS.memory).find({ createdBy: userId });
  const lettersWritten = await repo<LoveLetter>(COLLECTIONS.loveLetter).find({ fromUserId: userId });
  const moods = await repo<MoodEntry>(COLLECTIONS.moodEntry).find({ userId });

  const room = await repo<CoupleRoom>(COLLECTIONS.coupleRoom).findOne({ members: userId, status: "active" });
  let sharedLetters: LoveLetter[] = [];
  if (room) {
    const received = await repo<LoveLetter>(COLLECTIONS.loveLetter).find({ toUserId: userId });
    sharedLetters = received;
  }

  return {
    exportedAt: new Date().toISOString(),
    account: { userId, email: profile?.fullName ? undefined : undefined },
    profile,
    diaryEntries: entries.map((entry) => ({
      ...entry,
      visibility: entry.visibility,
    })),
    diaryComments: comments,
    diaryReactions: reactions,
    memories,
    lettersWritten,
    lettersReceived: sharedLetters,
    moods,
  };
}

export async function currentExport() {
  const context = await getCoupleContext();
  if (!context) return null;
  return exportAccountData(context.user.id);
}
