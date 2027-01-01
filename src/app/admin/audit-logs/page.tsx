import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { listAuditLogs } from "@/services/admin.service";
import { getUserById } from "@/services/profiles.service";

export const metadata: Metadata = { title: "Audit log" };

export default async function AdminAuditPage() {
  await requireAdmin();
  const logs = await listAuditLogs(200);
  const admins = new Map<string, string>();
  for (const log of logs) {
    if (!admins.has(log.adminId)) {
      const admin = await getUserById(log.adminId);
      admins.set(log.adminId, admin ? `${admin.name} (${admin.email})` : log.adminId);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Audit log</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Every administrative action is recorded with the acting admin, the target and a timestamp. Logs are append-only
          and never contain member content.
        </p>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="max-h-[70vh] overflow-y-auto">
          <table className="w-full text-left text-[12px]">
            <thead className="sticky top-0 bg-[var(--elevated)]/95 text-[10.5px] uppercase tracking-[0.12em] text-muted backdrop-blur">
              <tr>
                <th className="px-4 py-2.5 font-medium">When</th>
                <th className="px-4 py-2.5 font-medium">Admin</th>
                <th className="px-4 py-2.5 font-medium">Action</th>
                <th className="px-4 py-2.5 font-medium">Target</th>
                <th className="px-4 py-2.5 font-medium">Meta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-[var(--elevated)]/40">
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDateTime(log.createdAt)}</td>
                  <td className="px-4 py-2.5 text-ink">{admins.get(log.adminId) ?? log.adminId}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant="neutral">{log.action}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {log.targetType}
                    {log.targetId ? ` · ${log.targetId.slice(0, 8)}` : ""}
                  </td>
                  <td className="max-w-xs truncate px-4 py-2.5 font-mono text-[10.5px] text-muted">
                    {log.meta ? JSON.stringify(log.meta) : "—"}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted">
                    No admin actions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
