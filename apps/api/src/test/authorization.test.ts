import { describe, expect, it } from "vitest";
import { agent, adminAgent, createPet, registerUser } from "./helpers";

/**
 * Regression net for the authorization holes found in the pre-launch audit.
 *
 * Each test names the hole it guards. They are written against behaviour a
 * caller can observe, so they keep working if the implementation moves.
 */

describe("medical records are not world-readable", () => {
  // Pet ids are sequential and GET /api/pets lists them publicly, so an
  // unauthenticated pet-scoped read exposed every owner's health data.
  it("rejects an anonymous read of a pet's medical records", async () => {
    const owner = await registerUser("owner");
    const petId = await createPet(owner);

    const anon = await agent();
    const res = await anon.get(`/api/pets/${petId}/medical-records`);

    expect(res.status).toBe(401);
    expect(Array.isArray(res.body)).toBe(false);
  });

  it("rejects another signed-in user", async () => {
    const owner = await registerUser("owner");
    const petId = await createPet(owner);
    const stranger = await registerUser("stranger");

    const res = await stranger.agent.get(`/api/pets/${petId}/medical-records`);
    expect(res.status).toBe(403);
  });

  it("allows the owner", async () => {
    const owner = await registerUser("owner");
    const petId = await createPet(owner);

    const res = await owner.agent.get(`/api/pets/${petId}/medical-records`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("medical records cannot be attached to someone else's pet", () => {
  it("rejects a create naming a pet the caller does not own", async () => {
    const owner = await registerUser("owner");
    const petId = await createPet(owner);
    const stranger = await registerUser("stranger");

    const res = await stranger.agent.post("/api/pet-medical-records").send({
      petId,
      recordType: "vaccination",
      recordDate: new Date().toISOString(),
      description: "Injected by a stranger",
    });

    expect(res.status).toBe(403);
  });
});

describe("mass assignment", () => {
  // storage.update* applies whatever columns it is handed, so an unvalidated
  // body let a user move their own row into another account.
  it("will not move an appointment to another user via a body userId", async () => {
    const mine = await registerUser("mine");
    const other = await registerUser("other");

    const created = await mine.agent.post("/api/appointments").send({
      type: "checkup",
      date: new Date(Date.now() + 86_400_000).toISOString(),
      notes: "mine",
    });
    expect(created.status).toBe(201);
    const appointmentId = created.body.id;

    await mine.agent
      .put(`/api/appointments/${appointmentId}`)
      .send({ userId: other.id, notes: "hijacked" });

    // Whatever the response, the row must still belong to the original owner.
    const after = await mine.agent.get(`/api/appointments/${appointmentId}`);
    expect(after.status).toBe(200);
    expect(after.body.userId).toBe(mine.id);

    const victimList = await other.agent.get("/api/appointments");
    expect(victimList.status).toBe(200);
    expect(victimList.body.some((a: { id: number }) => a.id === appointmentId)).toBe(false);
  });

  it("will not let a body participantUserId inject an appointment into a stranger's list", async () => {
    const mine = await registerUser("mine");
    const victim = await registerUser("victim");

    const created = await mine.agent.post("/api/appointments").send({
      type: "meetup",
      date: new Date(Date.now() + 86_400_000).toISOString(),
      participantUserId: victim.id,
      notes: "uninvited",
    });
    expect(created.status).toBe(201);

    const victimList = await victim.agent.get("/api/appointments");
    expect(victimList.body.some((a: { id: number }) => a.id === created.body.id)).toBe(false);
  });
});

describe("testimonials", () => {
  it("ignores a client-supplied name and uses the session identity", async () => {
    const user = await registerUser("author");

    const res = await user.agent.post("/api/testimonials").send({
      name: "Somebody Else",
      petName: "Mittens",
      petType: "cat",
      content: "Lovely experience adopting from Biral Bari.",
      rating: 5,
    });

    expect(res.status).toBe(201);
    expect(res.body.name).not.toBe("Somebody Else");
  });

  it("rejects an out-of-range rating", async () => {
    const user = await registerUser("author");

    const res = await user.agent.post("/api/testimonials").send({
      petName: "Mittens",
      petType: "cat",
      content: "Rating should be bounded.",
      rating: 999999,
    });

    expect(res.status).toBe(400);
  });
});

describe("favourites", () => {
  it("rejects a pet id that does not exist", async () => {
    const user = await registerUser("fav");
    const res = await user.agent.post("/api/pets/99999999/favorite").send({ favorited: true });
    expect(res.status).toBe(404);
  });

  it("rejects a non-numeric pet id", async () => {
    const user = await registerUser("fav");
    const res = await user.agent.post("/api/pets/not-a-number/favorite").send({ favorited: true });
    expect(res.status).toBe(400);
  });
});

describe("admin-only routes reject ordinary users", () => {
  const adminRoutes: Array<[string, string]> = [
    ["get", "/api/admin/payments"],
    ["get", "/api/admin/users"],
    ["get", "/api/admin/appointments"],
    ["get", "/api/admin/contact-messages"],
  ];

  for (const [method, path] of adminRoutes) {
    it(`${method.toUpperCase()} ${path} is 401 anonymous and 403 for a user`, async () => {
      const anon = await agent();
      const anonRes = await (anon as any)[method](path);
      expect(anonRes.status).toBe(401);

      const user = await registerUser("plain");
      const userRes = await (user.agent as any)[method](path);
      expect(userRes.status).toBe(403);
    });
  }

  it("allows an admin", async () => {
    const admin = await adminAgent();
    const res = await admin.get("/api/admin/payments");
    expect(res.status).toBe(200);
  });
});

describe("registration cannot self-assign a role", () => {
  it("ignores a role in the body", async () => {
    const client = await agent();
    const username = `escalate${Date.now().toString(36)}`;

    const res = await client.post("/api/register").send({
      username,
      email: `${username}@example.test`,
      name: "Escalation Attempt",
      password: "TestPassw0rd123",
      role: "admin",
    });

    expect(res.status).toBe(201);
    expect(res.body.role).toBe("user");
  });
});
