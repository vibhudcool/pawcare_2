"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  CalendarDays,
  CalendarPlus,
  LayoutDashboard,
  Stethoscope,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/vet", label: "Overview", icon: LayoutDashboard },
  { href: "/vet/appointments", label: "My Appointments", icon: CalendarDays },
  { href: "/vet/slots", label: "Free Slots", icon: CalendarPlus },
  { href: "/vet/certificates", label: "Certificates", icon: Award },
];

export function VetShell({
  user,
  doctor,
  children,
}: {
  user: { name: string; email: string; image: string };
  doctor: { name: string; qualification: string; specialty: string } | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/vet" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-card lg:block">
        <div className="flex h-full flex-col">
          <div className="border-b border-border px-5 py-5">
            <Link href="/dashboard" aria-label="Back to dashboard">
              <Logo />
            </Link>
          </div>
          <div className="px-5 pt-4">
            <Badge className="border-transparent bg-primary/10 text-primary">
              <Stethoscope className="h-3.5 w-3.5" />
              Veterinarian portal
            </Badge>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-border p-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl bg-secondary/70 p-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs text-muted-foreground">
                  {doctor ? doctor.name : "Back to"}
                </span>
                <span className="block truncate">
                  {doctor ? "PawCare dashboard" : "PawCare dashboard"}
                </span>
              </span>
            </Link>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="lg:hidden">
                <Logo />
              </div>
              <Badge className="hidden border-transparent bg-primary/10 text-primary lg:inline-flex">
                <Stethoscope className="h-3.5 w-3.5" />
                {doctor ? doctor.name : "Signed in as vet"}
              </Badge>
            </div>
            <div className="flex items-center gap-3">
              <p className="hidden text-sm text-muted-foreground sm:block">
                {user.email}
              </p>
              <ThemeToggle className="h-9 w-9" />
            </div>
          </div>
          {/* Mobile nav */}
          <nav className="flex gap-1 overflow-x-auto px-4 pb-3 lg:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors",
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-secondary"
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
