import { describe, expect, it } from "vitest";
import { agent, registerUser } from "./helpers";
import { comparePasswords, hashPassword, needsRehash } from "../password";

describe("session lifecycle", () => {
  it("issues a session on login and drops it on logout", async () => {
    const user = await registerUser("session");

    const before = await user.agent.get("/api/user");
    expect(before.status).toBe(200);
    expect(before.body.username).toBe(user.username);

    const loggedOut = await user.agent.post("/api/logout");
    expect(loggedOut.status).toBe(200);

    // req.logout alone left the session row in the store and the cookie in the
    // browser; this is what proves it is actually destroyed.
    const after = await user.agent.get("/api/user");
    expect(after.status).toBe(401);
  });

  it("changes the session id on login, closing session fixation", async () => {
    const user = await registerUser("fixation");
    await user.agent.post("/api/logout");

    const anonymous = await user.agent.get("/api/user");
    const preLoginCookie = anonymous.headers["set-cookie"]?.[0];

    const login = await user.agent
      .post("/api/login")
      .send({ username: user.username, password: user.password });
    expect(login.status).toBe(200);

    const postLoginCookie = login.headers["set-cookie"]?.[0];
    expect(postLoginCookie).toBeDefined();
    if (preLoginCookie) {
      expect(postLoginCookie).not.toBe(preLoginCookie);
    }
  });

  it("marks the session cookie httpOnly", async () => {
    const user = await registerUser("cookie");
    const login = await user.agent
      .post("/api/login")
      .send({ username: user.username, password: user.password });

    const cookie = String(login.headers["set-cookie"]?.[0] ?? "");
    expect(cookie.toLowerCase()).toContain("httponly");
  });

  it("never returns the password hash", async () => {
    const user = await registerUser("nopass");
    const res = await user.agent.get("/api/user");

    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("password");
  });
});

describe("credentials", () => {
  it("rejects a wrong password with the same message as an unknown user", async () => {
    const user = await registerUser("creds");

    const wrongPassword = await user.agent
      .post("/api/login")
      .send({ username: user.username, password: "NotTheRightOne123" });
    const unknownUser = await user.agent
      .post("/api/login")
      .send({ username: "no-such-person", password: "NotTheRightOne123" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    // Identical responses, so the endpoint is not a user-enumeration oracle.
    expect(wrongPassword.body.message).toBe(unknownUser.body.message);
  });

  it("enforces the password policy at registration", async () => {
    const client = await agent();
    const res = await client.post("/api/register").send({
      username: `weak${Date.now().toString(36)}`,
      email: `weak${Date.now().toString(36)}@example.test`,
      name: "Weak Password",
      password: "short",
    });

    expect(res.status).toBe(400);
  });
});

describe("password hashing", () => {
  it("round-trips a password", async () => {
    const stored = await hashPassword("CorrectHorse123");
    expect(await comparePasswords("CorrectHorse123", stored)).toBe(true);
    expect(await comparePasswords("CorrectHorse124", stored)).toBe(false);
  });

  it("records its cost parameters so they can be raised later", async () => {
    const stored = await hashPassword("CorrectHorse123");
    // The old "<hash>.<salt>" format implied the parameters, which made any
    // cost increase a mass lockout.
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(needsRehash(stored)).toBe(false);
  });

  it("still verifies legacy hashes, and flags them for upgrade", async () => {
    const { scrypt, randomBytes } = await import("crypto");
    const salt = randomBytes(16).toString("hex");
    const legacy = await new Promise<string>((resolve, reject) => {
      scrypt("LegacyPass123", salt, 64, (err, key) =>
        err ? reject(err) : resolve(`${key.toString("hex")}.${salt}`),
      );
    });

    expect(await comparePasswords("LegacyPass123", legacy)).toBe(true);
    expect(await comparePasswords("WrongPass123", legacy)).toBe(false);
    expect(needsRehash(legacy)).toBe(true);
  });

  it("returns false rather than throwing on a malformed stored value", async () => {
    // An exception here escapes the passport verify callback and kills the process.
    expect(await comparePasswords("anything", "not-a-hash")).toBe(false);
    expect(await comparePasswords("anything", "")).toBe(false);
  });
});

describe("chat tickets", () => {
  it("requires a session", async () => {
    const anon = await agent();
    const res = await anon.get("/api/chat/ticket");
    expect(res.status).toBe(401);
  });

  it("issues a short-lived ticket to a signed-in user", async () => {
    const user = await registerUser("chat");
    const res = await user.agent.get("/api/chat/ticket");

    expect(res.status).toBe(200);
    expect(typeof res.body.ticket).toBe("string");
    expect(res.headers["cache-control"]).toContain("no-store");
  });
});
