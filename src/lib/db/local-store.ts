import fs from "node:fs";
import path from "node:path";

import type { Doc } from "./query";

/**
 * Persistent local document store.
 *
 * Between Us targets MongoDB Atlas. For local development, previews, and the
 * test suite we need the exact same documents to survive a server restart
 * without a MongoDB instance available, so this module keeps a JSON snapshot on
 * disk and mirrors MongoDB's document/array shape. Mongo remains the production
 * backend; the two backends are selected in `lib/db/index.ts`.
 */

export type LocalDatabase = Record<string, Doc[]>;

type StoreGlobal = typeof globalThis & {
  __betweenUsDb?: LocalDatabase;
  __betweenUsDirty?: boolean;
  __betweenUsTimer?: ReturnType<typeof setTimeout> | null;
  __betweenUsFlushHooks?: boolean;
};

const globalStore = globalThis as StoreGlobal;
const DATA_DIR = process.env.LOCAL_DB_DIR ?? path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "between-us.json");

function encode(value: unknown): unknown {
  if (value instanceof Date) return { $date: value.toISOString() };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Doc)
        .filter(([, val]) => val !== undefined)
        .map(([key, val]) => [key, encode(val)]),
    );
  }
  return value;
}

function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") {
    const record = value as Doc;
    if (typeof record.$date === "string" && Object.keys(record).length === 1) {
      return new Date(record.$date);
    }
    return Object.fromEntries(Object.entries(record).map(([key, val]) => [key, decode(val)]));
  }
  return value;
}

function load(): LocalDatabase {
  try {
    if (!fs.existsSync(DATA_FILE)) return {};
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    if (!raw.trim()) return {};
    return decode(JSON.parse(raw)) as LocalDatabase;
  } catch {
    return {};
  }
}

export function getLocalDatabase(): LocalDatabase {
  if (!globalStore.__betweenUsDb) {
    globalStore.__betweenUsDb = load();
    installFlushHooks();
  }
  return globalStore.__betweenUsDb;
}

export function markLocalDirty() {
  globalStore.__betweenUsDirty = true;
  if (globalStore.__betweenUsTimer) return;
  globalStore.__betweenUsTimer = setTimeout(() => {
    globalStore.__betweenUsTimer = null;
    flushLocalDatabase();
  }, 200);
  // Timers must not keep a short-lived script or test process alive.
  if (typeof globalStore.__betweenUsTimer?.unref === "function") {
    globalStore.__betweenUsTimer.unref();
  }
}

export function flushLocalDatabase() {
  if (!globalStore.__betweenUsDirty) return;
  const db = getLocalDatabase();
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(encode(db)), "utf8");
    fs.renameSync(tmp, DATA_FILE);
    globalStore.__betweenUsDirty = false;
  } catch {
    // A read-only filesystem (e.g. serverless build step) must not break the app.
  }
}

function installFlushHooks() {
  if (globalStore.__betweenUsFlushHooks) return;
  globalStore.__betweenUsFlushHooks = true;
  const flush = () => flushLocalDatabase();
  process.on("exit", flush);
  process.on("SIGINT", () => {
    flush();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    flush();
    process.exit(0);
  });
}

/** Test helper: drop every collection from the local store. */
export function resetLocalDatabase() {
  const db = getLocalDatabase();
  Object.keys(db).forEach((key) => {
    db[key] = [];
  });
  globalStore.__betweenUsDirty = true;
  flushLocalDatabase();
}
