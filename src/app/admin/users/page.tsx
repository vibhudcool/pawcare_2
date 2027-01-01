import { Search, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { UserActions } from "@/components/admin/user-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, timeAgo } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { listUsers } from "@/services/admin.service";

export const metadata: Metadata = { title: "Members" };

const FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "verified", label: "Verified" },
  { value: "unverified", label: "Unverified" },
  { value: "suspended", label: "Suspended" },
] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string; page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const filter = (FILTERS.find((item) => item.value === params.filter)?.value ?? "all") as
    | "all"
    | "verified"
    | "unverified"
    | "suspended";

  const result = await listUsers({ query: params.q ?? "", filter, page, pageSize: 20 });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-2xl font-semibold text-ink">Members</h1>
          <p className="mt-1 text-[12.5px] text-muted">
            {result.total} accounts · metadata and counts only. No diary, letter, mood or media content is available here.
          </p>
        </div>
        <form action="/admin/users" className="flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Search name or email"
              className="h-9 w-56 rounded-full border border-[var(--line)] bg-[var(--surface)] pl-8 pr-3 text-[12.5px] focus:border-rose-300 focus:outline-none"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" className="h-9">
            Search
          </Button>
        </form>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((item) => (
          <Link
            key={item.value}
            href={`/admin/users?filter=${item.value}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}`}
            className={`rounded-full border px-3 py-1.5 text-[12px] ${
              filter === item.value ? "border-transparent bg-deeprose text-white" : "border-[var(--line)] text-muted"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[12.5px]">
            <thead className="bg-[var(--elevated)]/70 text-[10.5px] uppercase tracking-[0.12em] text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Member</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Couple</th>
                <th className="px-4 py-2.5 font-medium">Pages</th>
                <th className="px-4 py-2.5 font-medium">Joined</th>
                <th className="px-4 py-2.5 font-medium">Last active</th>
                <th className="px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {result.items.map((user) => (
                <tr key={user.id} className="align-top hover:bg-[var(--elevated)]/40">
                  <td className="px-4 py-3">
                    <Link href={`/admin/users/${user.id}`} className="font-medium text-ink hover:text-deeprose">
                      {user.name}
                    </Link>
                    <p className="text-[11px] text-muted">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {user.emailVerified ? <Badge variant="success">verified</Badge> : <Badge variant="outline">unverified</Badge>}
                      {user.suspended && <Badge variant="danger">suspended</Badge>}
                      {user.role === "admin" && <Badge variant="lavender">admin</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">{user.coupleStatus === "connected" ? "Connected" : "Waiting"}</td>
                  <td className="px-4 py-3 text-muted">{user.diaryCount}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3 text-muted">{user.lastActiveAt ? timeAgo(user.lastActiveAt) : "—"}</td>
                  <td className="px-4 py-3">
                    <UserActions userId={user.id} suspended={user.suspended} role={user.role} compact />
                  </td>
                </tr>
              ))}
              {result.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted">
                    <Users className="mx-auto mb-2 size-5" />
                    No members match that search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: result.totalPages }, (_, index) => index + 1).map((number) => (
            <Link
              key={number}
              href={`/admin/users?page=${number}${filter !== "all" ? `&filter=${filter}` : ""}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}`}
              className={`flex size-8 items-center justify-center rounded-full text-[12px] ${
                number === result.page ? "bg-deeprose text-white" : "border border-[var(--line)] text-muted"
              }`}
            >
              {number}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
