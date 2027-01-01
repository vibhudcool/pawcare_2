import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The agreement between you and Between Us.",
};

const SECTIONS = [
  {
    title: "1. Your account",
    body: "You need an accurate email address and a password you keep to yourself. You are responsible for activity under your account. One account per person, one active partner per account.",
  },
  {
    title: "2. Your room",
    body: "A room is created only when two people both consent. Invitations can be cancelled and relationships can be disconnected at any time. After disconnection, shared access ends immediately.",
  },
  {
    title: "3. Your content",
    body: "You own everything you write. You grant us the limited licence needed to store, display and transmit it to your partner and yourself — nothing more. We do not use your content to train models, rank feeds or advertise.",
  },
  {
    title: "4. Acceptable use",
    body: "Do not upload illegal content, harass another person, attempt to access another couple's room, or use the platform to impersonate someone. Accounts can be suspended for abuse; you will be able to export your own content first where the law allows.",
  },
  {
    title: "5. Availability and changes",
    body: "Between Us is provided as-is. We aim for high availability but cannot promise uninterrupted service. We may update these terms; material changes will be announced inside the app before they take effect.",
  },
  {
    title: "6. Ending the agreement",
    body: "You may delete your account at any time from Settings. We may suspend accounts that break these terms or endanger other members. On deletion we remove your content and credentials, retaining only what audit obligations require.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-500">Terms</p>
      <h1 className="display mt-3 text-4xl font-semibold text-ink">Terms of use</h1>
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
