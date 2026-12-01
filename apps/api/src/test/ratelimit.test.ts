// Rate limiters are skipped under NODE_ENV=test unless this is set, so the rest
// of the suite can exercise handlers freely. Set before the app is imported;
// security.ts reads it per request, and this file runs in its own process.
process.env.RATE_LIMIT_IN_TEST = "true";

import { describe, expect, it } from "vitest";
import { agent } from "./helpers";

describe("login rate limiting", () => {
  it("starts refusing after repeated failures", async () => {
    const client = await agent();
    const statuses: number[] = [];

    // authLimiter allows 10 failures per 15 minutes per IP. Each attempt costs
    // a scrypt hash, which is what made this both a brute-force surface and a
    // memory-exhaustion vector.
    for (let i = 0; i < 13; i += 1) {
      const res = await client
        .post("/api/login")
        .send({ username: "nobody-here", password: "WrongPassword123" });
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 5).every((status) => status === 401)).toBe(true);
    expect(statuses).toContain(429);
  });
});

describe("public write rate limiting", () => {
  it("limits unauthenticated contact submissions", async () => {
    const client = await agent();
    const statuses: number[] = [];

    // Every accepted request inserts a row, from an unauthenticated caller.
    for (let i = 0; i < 13; i += 1) {
      const res = await client.post("/api/contact").send({
        name: "Spammer",
        email: "spam@example.test",
        subject: "hello",
        message: `message ${i}`,
      });
      statuses.push(res.status);
    }

    expect(statuses).toContain(429);
  });
});
