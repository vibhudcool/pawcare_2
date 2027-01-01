import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/tests/**/*.test.ts"],
    setupFiles: ["src/tests/setup.ts"],
    pool: "forks",
    testTimeout: 20_000,
    env: {
      LOCAL_DB_DIR: ".data/test-runner",
      MONGODB_URI: "",
      BETTER_AUTH_SECRET: "test-secret-for-vitest-only-not-real",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    },
  },
});
