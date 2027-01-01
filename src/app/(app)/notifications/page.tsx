import { Bell } from "lucide-react";
import type { Metadata } from "next";

import { NotificationList } from "@/components/shared/notification-list";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/session";
import { listNotifications } from "@/services/notifications.service";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await listNotifications(user.id, { limit: 60 });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Notifications"
        title="Everything waiting for you"
        description="In-app notices only. Email and push can be tuned in settings, and previews never contain private words."
        actions={<Bell className="size-5 text-rose-400" />}
      />
      <NotificationList
        items={items.map((item) => ({
          id: item._id,
          title: item.title,
          body: item.body,
          href: item.href ?? null,
          read: Boolean(item.readAt),
          createdAt: new Date(item.createdAt).toISOString(),
          type: item.type,
        }))}
      />
    </div>
  );
}
