import type { Metadata } from "next";

import { AnnouncementForm, AnnouncementToggle } from "@/components/admin/admin-forms";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { listAnnouncements } from "@/services/admin.service";

export const metadata: Metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  await requireAdmin();
  const announcements = await listAnnouncements();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Announcements</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Shown on member dashboards. Keep them warm and short — nobody joined for release notes.
        </p>
      </div>

      <section className="surface-card p-5">
        <AnnouncementForm />
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        {announcements.map((announcement) => (
          <article key={announcement._id} className="surface-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="display text-[14px] font-semibold text-ink">{announcement.title}</p>
              <Badge variant={announcement.active ? "success" : "outline"}>{announcement.active ? "live" : "hidden"}</Badge>
              <Badge variant="neutral">{announcement.level}</Badge>
              <span className="ml-auto text-[10.5px] text-muted">{formatDate(announcement.createdAt)}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-[12.5px] leading-relaxed text-muted">{announcement.body}</p>
            <div className="mt-2">
              <AnnouncementToggle id={announcement._id} active={announcement.active} />
            </div>
          </article>
        ))}
        {announcements.length === 0 && <p className="text-[12.5px] text-muted">No announcements yet.</p>}
      </div>
    </div>
  );
}
