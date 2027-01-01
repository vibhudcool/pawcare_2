import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { beforeEach } from "vitest";

// Each test file gets its own throwaway document store so specs never touch the
// developer's `.data/between-us.json` and never leak state into each other.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "between-us-test-"));
process.env.LOCAL_DB_DIR = dir;
process.env.MONGODB_URI = "";
process.env.BETTER_AUTH_SECRET = "test-secret-for-vitest-only-not-real";

beforeEach(() => {
  const store = globalThis as typeof globalThis & {
    __betweenUsDb?: unknown;
    __betweenUsDirty?: boolean;
    __betweenUsTimer?: ReturnType<typeof setTimeout> | null;
  };
  store.__betweenUsDb = undefined;
  store.__betweenUsDirty = false;
  if (store.__betweenUsTimer) clearTimeout(store.__betweenUsTimer);
  store.__betweenUsTimer = null;
  for (const file of fs.readdirSync(dir)) fs.rmSync(path.join(dir, file), { force: true });
});
