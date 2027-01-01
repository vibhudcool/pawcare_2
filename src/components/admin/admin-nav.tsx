"use client";

import {
  BarChart3,
  FileClock,
  Flag,
  Home,
  LifeBuoy,
  ListChecks,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
  HeartHandshake,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: Home },
  { href: "/admin/users", label: "Members", icon: Users },
  { href: "/admin/couples", label: "Couples", icon: HeartHandshake },
  { href: "/admin/achievements", label: "Achievements", icon: Trophy },
  { href: "/admin/questions", label: "Questions", icon: ListChecks },
  { href: "/admin/announcements", label: "Announcements", icon: Flag },
  { href: "/admin/support", label: "Support", icon: LifeBuoy },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/audit-logs", label: "Audit log", icon: FileClock },
  { href: "/admin/settings", label: "Platform", icon: Settings },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="scrollbar-none flex gap-1 overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-1.5">
      {ITEMS.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[12.5px] font-medium transition-colors",
              active
                ? "bg-deeprose text-white shadow-sm"
                : "text-muted hover:bg-[var(--elevated)] hover:text-ink",
            )}
          >
            <item.icon className="size-3.5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShield() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
      <ShieldCheck className="size-3" /> Admins never see private content
    </span>
  );
}
