import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AdminNav, AdminShield } from "@/components/admin/admin-nav";
import { Logo } from "@/components/shared/logo";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Between Us admin" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-dvh bg-[var(--canvas)]">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Logo showWordmark href="/admin" />
          <span className="rounded-full bg-[var(--elevated)] px-2 py-0.5 text-[10.5px] uppercase tracking-[0.16em] text-muted">
            Admin
          </span>
          <div className="ml-auto flex items-center gap-3">
            <AdminShield />
            <span className="hidden text-[11.5px] text-muted sm:inline">{admin.email}</span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-deeprose hover:underline dark:text-rose-200"
            >
              <ArrowLeft className="size-3.5" /> Back to app
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6">
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
