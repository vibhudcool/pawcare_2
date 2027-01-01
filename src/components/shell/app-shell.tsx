"use client";

import {
  BookHeart,
  CalendarHeart,
  ChevronLeft,
  Film,
  Flame,
  HeartHandshake,
  Home,
  Images,
  ListChecks,
  LogOut,
  MailOpen,
  Menu,
  MessageCircleHeart,
  Mic,
  Plus,
  Settings,
  ShieldCheck,
  Smile,
  Sparkles,
  Trophy,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "@/components/shared/logo";
import { UserAvatar } from "@/components/shared/user-avatar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const GROUPS = [
  {
    label: "Our space",
    items: [
      { href: "/dashboard", label: "Home", icon: Home },
      { href: "/diary", label: "My diary", icon: BookHeart },
      { href: "/partner-diary", label: "Partner's diary", icon: HeartHandshake },
      { href: "/memories", label: "Memories", icon: Images },
      { href: "/albums", label: "Albums", icon: Images },
    ],
  },
  {
    label: "Rituals",
    items: [
      { href: "/daily-question", label: "Daily question", icon: MessageCircleHeart },
      { href: "/mood", label: "Mood", icon: Smile },
      { href: "/letters", label: "Love letters", icon: MailOpen },
      { href: "/open-when", label: "Open when", icon: HeartHandshake },
      { href: "/bucket-list", label: "Bucket list", icon: ListChecks },
      { href: "/calendar", label: "Calendar", icon: CalendarHeart },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/streaks", label: "Streaks", icon: Flame },
      { href: "/achievements", label: "Achievements", icon: Trophy },
      { href: "/voice-memories", label: "Voice memories", icon: Mic },
      { href: "/on-this-day", label: "On this day", icon: Sparkles },
      { href: "/rewind", label: "Yearly rewind", icon: Film },
    ],
  },
  {
    label: "You",
    items: [
      { href: "/profile", label: "Profile", icon: User },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
] as const;

const MOBILE_ITEMS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/diary", label: "Diary", icon: BookHeart },
  { href: "/memories", label: "Memories", icon: Images },
  { href: "/streaks", label: "Streaks", icon: Flame },
] as const;

export type ShellUser = {
  name: string;
  email: string;
  image: string | null;
  role: string;
  emailVerified: boolean;
  nickname: string | null;
  partnerName: string | null;
  roomCode: string | null;
};

export function AppShell({
  user,
  unreadCount,
  children,
  banner,
}: {
  user: ShellUser;
  unreadCount: number;
  banner?: { message: string; level: "info" | "warning" } | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("betweenus-sidebar") === "collapsed");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      try {
        localStorage.setItem("betweenus-sidebar", next ? "collapsed" : "open");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const signOut = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  const displayName = user.nickname?.trim() || user.name;

  return (
    <div className="min-h-dvh bg-[var(--canvas)]">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[var(--line)] bg-[var(--surface)]/85 backdrop-blur-xl transition-[width] duration-300 lg:flex",
          collapsed ? "w-[76px]" : "w-[248px]",
        )}
      >
        <div className={cn("flex h-16 items-center border-b border-[var(--line)] px-4", collapsed && "justify-center px-0")}>
          <Logo showWordmark={!collapsed} href="/dashboard" />
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted/80">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                          collapsed && "justify-center px-0",
                          active
                            ? "bg-rose-100/80 text-deeprose dark:bg-rose-300/15 dark:text-rose-200"
                            : "text-muted hover:bg-rose-50/70 hover:text-ink dark:hover:bg-white/5",
                        )}
                      >
                        <item.icon className={cn("size-[17px] shrink-0", active && "text-deeprose dark:text-rose-200")} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {user.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-2.5 rounded-xl border border-dashed border-[var(--line)] px-2.5 py-2 text-[13px] font-medium text-muted transition-colors hover:border-rose-300 hover:text-deeprose",
                collapsed && "justify-center px-0",
              )}
            >
              <ShieldCheck className="size-[17px]" />
              {!collapsed && "Admin portal"}
            </Link>
          )}
        </nav>

        <div className="border-t border-[var(--line)] p-3">
          <button
            type="button"
            onClick={toggleCollapsed}
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-medium text-muted transition-colors hover:bg-rose-50/70 hover:text-ink dark:hover:bg-white/5"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-midnight/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[268px] animate-fade-up border-r border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between pb-3">
              <Logo href="/dashboard" />
              <Button variant="ghost" size="icon-sm" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="size-4" />
              </Button>
            </div>
            <nav className="h-[calc(100dvh-10rem)] space-y-4 overflow-y-auto">
              {GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted/80">
                    {group.label}
                  </p>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            className={cn(
                              "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium",
                              active
                                ? "bg-rose-100/80 text-deeprose dark:bg-rose-300/15 dark:text-rose-200"
                                : "text-muted",
                            )}
                          >
                            <item.icon className="size-[17px]" />
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              {user.role === "admin" && (
                <Link href="/admin" className="flex items-center gap-2.5 px-2.5 py-2 text-[13.5px] font-medium text-muted">
                  <ShieldCheck className="size-[17px]" /> Admin portal
                </Link>
              )}
            </nav>
            <button
              type="button"
              onClick={signOut}
              className="mt-2 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] font-medium text-red-600 dark:text-red-300"
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </div>
      )}

      <div className={cn("transition-[padding] duration-300 lg:pl-[248px]", collapsed && "lg:pl-[76px]")}>
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--canvas)]/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </Button>
            <div className="lg:hidden">
              <Logo showWordmark={false} href="/dashboard" />
            </div>

            <div className="hidden min-w-0 flex-col sm:flex">
              <p className="truncate text-[13px] font-medium text-ink">Hi {displayName}</p>
              <p className="truncate text-[11px] text-muted">
                {user.partnerName ? `Connected with ${user.partnerName}` : "Waiting for your partner to join"}
                {user.roomCode ? ` · room ${user.roomCode}` : ""}
              </p>
            </div>

            <div className="ml-auto flex items-center gap-1">
              {!user.emailVerified && (
                <Link href="/verify-email" className="hidden sm:block">
                  <Badge variant="warning">Verify email</Badge>
                </Link>
              )}
              <Button asChild variant="ghost" size="icon" aria-label="Write a new diary page" className="sm:hidden">
                <Link href="/diary/new">
                  <Plus className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="icon" className="relative" aria-label="Notifications">
                <Link href="/notifications">
                  <Sparkles className="size-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-deeprose px-1 text-[9px] font-semibold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Link>
              </Button>
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className="ml-1 rounded-full focus-visible:outline-none" aria-label="Account menu">
                    <UserAvatar name={displayName} src={user.image} size="sm" ring />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                      <User className="size-4" /> My profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/achievements">
                      <Trophy className="size-4" /> Achievements
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings">
                      <Settings className="size-4" /> Settings
                    </Link>
                  </DropdownMenuItem>
                  {user.role === "admin" && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin">
                        <ShieldCheck className="size-4" /> Admin portal
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => void signOut()}>
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {banner && (
            <div
              className={cn(
                "border-t px-4 py-2 text-center text-[12.5px] sm:px-6",
                banner.level === "warning"
                  ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200"
                  : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-300/20 dark:bg-rose-300/10 dark:text-rose-200",
              )}
            >
              {banner.message}
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-xl lg:hidden safe-bottom">
        <div className="relative mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
          {MOBILE_ITEMS.slice(0, 2).map((item) => (
            <MobileTab key={item.href} item={item} active={pathname.startsWith(item.href)} />
          ))}
          <Link
            href="/diary/new"
            aria-label="Write a diary page"
            className="-mt-6 flex size-14 items-center justify-center rounded-full bg-rose-lavender text-white shadow-glow"
          >
            <Plus className="size-6" />
          </Link>
          {MOBILE_ITEMS.slice(2).map((item) => (
            <MobileTab key={item.href} item={item} active={pathname.startsWith(item.href)} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function MobileTab({
  item,
  active,
}: {
  item: { href: string; label: string; icon: typeof Home };
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      className={cn(
        "flex w-16 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors",
        active ? "text-deeprose dark:text-rose-200" : "text-muted",
      )}
    >
      <item.icon className="size-[18px]" />
      {item.label}
    </Link>
  );
}
