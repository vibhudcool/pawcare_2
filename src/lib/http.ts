import { NextResponse } from "next/server";

import type { SessionUser } from "@/types";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function paginationFrom(url: URL, defaultPageSize = 12) {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSizeRaw = Number(url.searchParams.get("pageSize") ?? defaultPageSize) || defaultPageSize;
  const pageSize = Math.min(60, Math.max(1, pageSizeRaw));
  return { page, pageSize, skip: (page - 1) * pageSize };
}

/** Constant-time-ish comparison for shared secrets (cron secret, webhooks). */
export function safeSecretEquals(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

export type ApiContext = {
  user: SessionUser;
};
