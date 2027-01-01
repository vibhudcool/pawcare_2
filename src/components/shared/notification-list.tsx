"use client";

import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";

import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notifications";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type NotificationRow = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
  type: string;
};

export function NotificationList({ items }: { items: NotificationRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const read = (id: string) => {
    startTransition(async () => {
      const result = await markNotificationRead(id);
      if (!result.ok) toast.error(result.error);
      else router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted">
          {items.filter((item) => !item.read).length} unread of {items.length}
        </p>
        <Button
          size="sm"
          variant="secondary"
          disabled={pending || items.every((item) => item.read)}
          onClick={() =>
            startTransition(async () => {
              const result = await markAllNotificationsRead();
              if (!result.ok) toast.error(result.error);
              else {
                toast.success("All caught up");
                router.refresh();
              }
            })
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />} Mark all read
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-2 px-6 py-14 text-center">
          <Bell className="size-6 text-muted" />
          <p className="display text-base font-semibold text-ink">Nothing new</p>
          <p className="max-w-sm text-[12.5px] text-muted">
            Streak reminders, reactions and letters will show up here. Notification previews never include private
            content.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                "surface-card flex items-start gap-3 p-4 transition-colors",
                !item.read && "border-rose-200/70 bg-rose-50/40 dark:border-rose-300/20 dark:bg-rose-300/5",
              )}
            >
              <span className={cn("mt-1 size-2 shrink-0 rounded-full", item.read ? "bg-[var(--line)]" : "bg-rose-400")} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-ink">{item.title}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{item.body}</p>
                <div className="mt-1.5 flex items-center gap-3 text-[10.5px] text-muted">
                  <span>{timeAgo(item.createdAt)}</span>
                  {item.href && (
                    <Link
                      href={item.href}
                      onClick={() => read(item.id)}
                      className="font-medium text-deeprose hover:underline dark:text-rose-200"
                    >
                      Open
                    </Link>
                  )}
                  {!item.read && (
                    <button type="button" onClick={() => read(item.id)} className="hover:text-ink">
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
