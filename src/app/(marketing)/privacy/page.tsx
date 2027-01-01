import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Between Us collects, stores and protects your private couple data.",
};

const SECTIONS = [
  {
    title: "1. What we collect",
    body: "Account data (name, email, hashed password or Google account id, verification status), the profile details you choose to add (nickname, birthday, timezone, photos), and everything you create inside your couple room: diary entries, memories, letters, moods, answers, bucket list items, calendar dates, voice recordings and media. We also keep minimal operational logs, deliberately stripped of content.",
  },
  {
    title: "2. Who can see it",
    body: "You, and the one partner you are connected with — plus whatever you explicitly share. Private diary entries are visible only to their author. Shared entries are visible to both members of your room. No other user can reach your room: every read re-checks room membership on the server, so changing a URL or an API parameter returns nothing.",
  },
  {
    title: "3. What administrators can see",
    body: "Account metadata (email, verification and suspension status, creation date, last activity), aggregate statistics (counts of users, couples, diaries, memories, achievements), support tickets you open, and audit logs of admin actions. Administrators cannot read diaries, letters, mood notes, answers, media or voice recordings — the admin data layer has no query that returns that content.",
  },
  {
    title: "4. Encryption and its limits",
    body: "All traffic uses HTTPS. Sensitive authentication material is hashed by Better Auth; sessions use HttpOnly, SameSite cookies. Media is served through membership-checked routes (or signed Cloudinary delivery), never through a public bucket path. Your diaries and letters are not currently end-to-end encrypted: content is encrypted at rest by our database provider, but a server operator with infrastructure access could technically read it. We will say so loudly if that ever changes.",
  },
  {
    title: "5. Third parties",
    body: "MongoDB Atlas (database), Cloudinary (media storage when configured), Resend (transactional email), Google (optional OAuth sign-in), Vercel (hosting), and a web-push service when you enable notifications. We never sell data and never share it for advertising. Push payloads and emails deliberately exclude private content.",
  },
  {
    title: "6. Retention and deletion",
    body: "Your content stays until you delete it or close your account. Disconnecting from a partner revokes shared access immediately; your own entries remain yours to export. Account deletion is processed on request: we remove your content, your profile and your authentication records, keeping only the minimum records required for audit and legal obligations.",
  },
  {
    title: "7. Your controls",
    body: "Export everything you have written (Settings → Export), toggle field-level privacy for your birthday, relationship start date, streaks, moods and achievements, choose per-entry visibility, control email and push notifications, and request deletion at any time.",
  },
  {
    title: "8. Contact",
    body: "Reach us from Settings → Support inside your account. We answer privacy questions within seven days.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-500">Privacy</p>
      <h1 className="display mt-3 text-4xl font-semibold text-ink">Privacy policy</h1>
      <p className="mt-3 text-sm text-muted">Last updated: January 2027</p>
      <div className="mt-10 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="display text-lg font-semibold text-ink">{section.title}</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
