"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Shield } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ADMIN_NAV } from "@/lib/constants";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; image: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-card lg:block">
        <div className="flex h-full flex-col">
          <div className="border-b border-border px-5 py-5">
            <Link href="/admin" aria-label="Admin portal">
              <Logo />
            </Link>
          </div>
          <div className="px-5 pt-4">
            <Badge className="border-transparent bg-secondary/40 text-burgundy">
              <Shield className="h-3.5 w-3.5" />
              Admin portal
            </Badge>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 border-l-2 px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition-colors",
                  isActive(item.href)
                    ? "border-burgundy bg-secondary/50 text-burgundy"
                    : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-border p-4">
            <div className="mb-3 flex items-center gap-3 rounded-lg bg-secondary/60 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/30 text-sm font-semibold text-burgundy">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </span>
            </div>
            <Button variant="outline" className="w-full" onClick={handleLogout}>
              <LogOut />
              Logout
            </Button>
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
              <Badge className="hidden border-transparent bg-secondary/40 text-burgundy lg:inline-flex">
                <Shield className="h-3.5 w-3.5" />
                Signed in as admin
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
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-2 border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors",
                  isActive(item.href)
                    ? "border-burgundy bg-secondary/50 text-burgundy"
                    : "border-transparent text-muted-foreground hover:bg-muted"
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
