"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellRing,
  CalendarCheck2,
  CheckCheck,
  CreditCard,
  PartyPopper,
  Star,
} from "lucide-react";
import * as sonner from "sonner";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/actions/notifications";
import type { NotificationDTO } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ICONS: Record<NotificationDTO["type"], typeof Bell> = {
  status: CalendarCheck2,
  rating_request: Star,
  payment: CreditCard,
  welcome: PartyPopper,
};

const ACCENT: Record<NotificationDTO["type"], string> = {
  status: "bg-primary/25 text-burgundy",
  rating_request: "bg-secondary/40 text-burgundy",
  payment: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  welcome: "bg-secondary text-secondary-foreground",
};

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationDTO[]>(
    []
  );
  const [loading, setLoading] = React.useState(true);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  async function refresh(initial = false) {
    const result = await listNotifications();
    if (result.success && result.data) {
      setNotifications(result.data);
    }
    if (initial) setLoading(false);
  }

  React.useEffect(() => {
    refresh(true);
    // Keep the bell fresh while the user stays logged in.
    const timer = setInterval(() => refresh(false), 30000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    function onClick(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = notifications.filter((item) => !item.isRead).length;

  async function openNotification(notification: NotificationDTO) {
    await markNotificationRead(notification.id);
    setNotifications((items) =>
      items.map((item) =>
        item.id === notification.id ? { ...item, isRead: true } : item
      )
    );
    setOpen(false);

    if (notification.type === "rating_request" && notification.appointmentId) {
      router.push(`/dashboard/appointments?feedback=${notification.appointmentId}`);
      router.refresh();
      return;
    }
    router.push("/dashboard/appointments");
  }

  async function markAll() {
    const result = await markAllNotificationsRead();
    if (!result.success) {
      sonner.toast.error(result.error);
      return;
    }
    setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
    sonner.toast.success("All notifications marked as read.");
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-secondary"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        {unread > 0 ? (
          <BellRing className="h-5 w-5" />
        ) : (
          <Bell className="h-5 w-5" />
        )}
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy px-1 text-[10px] font-semibold text-burgundy-foreground shadow-soft">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-card shadow-lift animate-fade-in">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-display text-sm font-bold text-foreground">
              Notifications
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={markAll}
              disabled={unread === 0}
              className="h-8 px-2 text-xs"
            >
              <CheckCheck />
              Mark all read
            </Button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                Loading…
              </p>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                Nothing here yet.
              </p>
            ) : (
              notifications.map((notification) => {
                const Icon = ICONS[notification.type];
                const actionable = notification.type === "rating_request";
                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={cn(
                      "flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-secondary/60",
                      !notification.isRead && "bg-primary/[0.04]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        ACCENT[notification.type]
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-foreground">
                          {notification.title}
                        </span>
                        {!notification.isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-burgundy" />
                        )}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {notification.message}
                      </span>
                      {actionable && (
                        <Badge className="mt-1.5 border-transparent bg-burgundy/15 text-burgundy">
                          <Star className="h-3 w-3" />
                          Rate now
                        </Badge>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
