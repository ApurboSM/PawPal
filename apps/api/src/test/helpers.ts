import type { Express } from "express";
import request from "supertest";
import { createApp } from "../app";

/**
 * Shared test harness.
 *
 * Tests drive the real app built by createApp(), so the middleware order,
 * security headers, origin check and error handler under test are the ones that
 * ship. Storage is MemStorage, because vitest.config.ts blanks DATABASE_URL.
 */

/** The origin the CSRF check accepts; see WEB_ORIGIN in vitest.config.ts. */
export const ORIGIN = "http://localhost:5175";

let cached: Express | undefined;

let building: Promise<Express> | undefined;

export async function getApp(): Promise<Express> {
  if (cached) return cached;
  // Assigning the promise, not the awaited value, so concurrent callers in the
  // same file share one app rather than racing to build two.
  building ??= createApp().then(({ app }) => {
    cached = app;
    return app;
  });
  return building;
}

export type Agent = ReturnType<typeof request.agent>;

/** A cookie-persisting client that sends the Origin header on every request. */
export async function agent(): Promise<Agent> {
  const app = await getApp();
  return request.agent(app).set("Origin", ORIGIN) as Agent;
}

let unique = 0;
export function uniqueName(prefix: string): string {
  unique += 1;
  return `${prefix}${Date.now().toString(36)}${unique}`;
}

export interface TestUser {
  agent: Agent;
  id: number;
  username: string;
  password: string;
}

/** Registers a user and returns a logged-in agent for them. */
export async function registerUser(prefix = "user"): Promise<TestUser> {
  const client = await agent();
  const username = uniqueName(prefix);
  const password = "TestPassw0rd123";

  const res = await client.post("/api/register").send({
    username,
    email: `${username}@example.test`,
    name: `Test ${username}`,
    password,
  });

  if (res.status !== 201 && res.status !== 200) {
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return { agent: client, id: res.body.id, username, password };
}

/**
 * Logs in as the seeded MemStorage admin.
 *
 * MemStorage creates a dev admin on construction; DatabaseStorage no longer
 * creates one at all. See storage.ts.
 */
export async function adminAgent(): Promise<Agent> {
  const client = await agent();
  const res = await client.post("/api/login").send({ username: "admin", password: "admin" });
  if (res.status !== 200) {
    throw new Error(`admin login failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return client;
}

/** A pet owned by the given user, created through the public listings route. */
export async function createPet(owner: TestUser): Promise<number> {
  const res = await owner.agent.post("/api/pets/listings").send({
    name: uniqueName("Pet"),
    species: "cat",
    breed: "Mixed",
    age: 12,
    gender: "female",
    size: "small",
    description: "A calm cat looking for a home.",
    imageUrl: "https://example.test/cat.png",
    status: "available",
    location: "Dhaka",
    healthDetails: "Vaccinated",
    goodWith: { kids: true },
  });

  if (res.status !== 201) {
    throw new Error(`createPet failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.id;
}
