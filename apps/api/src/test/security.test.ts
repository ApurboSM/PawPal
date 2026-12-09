import { describe, expect, it } from "vitest";
import { agent, getApp, ORIGIN, registerUser } from "./helpers";
import request from "supertest";

/** A real 1x1 PNG, so the magic-byte check sees genuine image bytes. */
const REAL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

describe("security headers", () => {
  it("sets the headers that stop content sniffing and framing", async () => {
    const client = await agent();
    const res = await client.get("/api/pets");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["content-security-policy"]).toBeDefined();
    expect(res.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    // Advertising the stack gives scanners a free hint.
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});

describe("CSRF origin check", () => {
  it("rejects a state-changing request from another origin", async () => {
    const app = await getApp();
    const res = await request(app)
      .post("/api/contact")
      .set("Origin", "https://attacker.test")
      .send({
        name: "Mallory",
        email: "mallory@attacker.test",
        subject: "hello",
        message: "cross-site",
      });

    expect(res.status).toBe(403);
  });

  it("allows the configured origin", async () => {
    const app = await getApp();
    const res = await request(app).post("/api/contact").set("Origin", ORIGIN).send({
      name: "Real Visitor",
      email: "visitor@example.test",
      subject: "hello",
      message: "This should go through.",
    });

    expect(res.status).toBeLessThan(400);
  });

  it("does not block safe methods from another origin", async () => {
    const app = await getApp();
    const res = await request(app).get("/api/pets").set("Origin", "https://attacker.test");
    expect(res.status).toBe(200);
  });
});

describe("upload content validation", () => {
  // The exact chain from the audit: a client-chosen extension plus a
  // client-declared MIME meant an HTML file could be stored and later served
  // from an origin the site proxies.
  it("rejects an HTML file masquerading as a PNG", async () => {
    const user = await registerUser("uploader");

    const res = await user.agent
      .post("/api/uploads/pet-image")
      .attach("file", Buffer.from("<html><script>alert(1)</script></html>"), {
        filename: "x.html",
        contentType: "image/png",
      });

    expect(res.status).toBe(400);
    expect(String(res.body.message)).toMatch(/supported image/i);
  });

  it("rejects an SVG, which can carry script", async () => {
    const user = await registerUser("uploader");

    const res = await user.agent
      .post("/api/uploads/pet-image")
      .attach("file", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'), {
        filename: "x.svg",
        contentType: "image/svg+xml",
      });

    expect(res.status).toBe(400);
    expect(String(res.body.message)).toMatch(/supported image/i);
  });

  it("accepts real image bytes past the content check", async () => {
    const user = await registerUser("uploader");

    const res = await user.agent
      .post("/api/uploads/pet-image")
      .attach("file", REAL_PNG, { filename: "whatever.txt", contentType: "text/plain" });

    // Cloudinary is not configured in the test environment, so this cannot
    // succeed — but it must fail for that reason and not because the bytes were
    // rejected. The declared text/plain being ignored is the point.
    expect(String(res.body.message)).not.toMatch(/supported image/i);
  });

  it("requires authentication to upload", async () => {
    const anon = await agent();
    const res = await anon
      .post("/api/uploads/pet-image")
      .attach("file", REAL_PNG, { filename: "a.png", contentType: "image/png" });

    expect(res.status).toBe(401);
  });
});

describe("error responses", () => {
  it("answers unknown API routes as JSON", async () => {
    const client = await agent();
    const res = await client.get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body.message).toBe("Not found");
  });
});
