import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Each file gets its own process so the in-memory storage singleton and the
    // rate-limiter counters start clean, and so a file that enables rate
    // limiting cannot leak that into the others.
    isolate: true,
    pool: "forks",
    env: {
      NODE_ENV: "test",
      // Set to empty rather than deleted: dotenv skips keys already present in
      // process.env, so this stops apps/api/.env from pointing the suite at a
      // real database. Tests run against MemStorage.
      DATABASE_URL: "",
      SESSION_SECRET: "test-session-secret-at-least-32-chars-long",
      CHAT_TICKET_SECRET: "test-chat-ticket-secret-at-least-32-chars",
      WEB_ORIGIN: "http://localhost:5175",
    },
    testTimeout: 20_000,
  },
});
