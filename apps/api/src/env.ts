import path from "path";
import { config } from "dotenv";
import { z } from "zod";

// Load apps/api/.env when running the API from its own workspace
config({ path: path.resolve(process.cwd(), ".env") });
// Also try the repo root .env when running from apps/api
config({ path: path.resolve(process.cwd(), "..", ".env") });

/**
 * Fail-fast configuration.
 *
 * This file used to load dotenv and stop there, which pushed every "is this set?"
 * decision out into the codebase and made the answers inconsistent: a missing
 * SESSION_SECRET threw, a missing DATABASE_URL silently downgraded the whole app
 * to in-memory storage. A misconfigured deploy should refuse to boot, loudly,
 * rather than come up in a degraded state that still looks healthy.
 */

const isProd = process.env.NODE_ENV === "production";

/** Required in production, optional elsewhere so local dev and tests stay cheap. */
const prodRequired = (inner: z.ZodString, name: string) =>
  isProd
    ? inner.refine((v) => v.length > 0, `${name} is required in production`)
    : inner.optional();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),

  DATABASE_URL: prodRequired(
    z.string().min(1).refine((v) => /^postgres(ql)?:\/\//.test(v), "DATABASE_URL must be a postgres:// URL"),
    "DATABASE_URL",
  ),

  // Signs session cookies. 32 chars is the floor for a value that protects logins.
  SESSION_SECRET: prodRequired(z.string().min(32, "SESSION_SECRET must be at least 32 characters"), "SESSION_SECRET"),

  // Separate from SESSION_SECRET on purpose: one leaked secret should not
  // compromise both the session cookie and the chat socket tickets.
  CHAT_TICKET_SECRET: z.string().min(32, "CHAT_TICKET_SECRET must be at least 32 characters").optional(),

  // Comma-separated list of browser origins allowed to call the API and to send
  // state-changing requests. Drives both CORS and the CSRF origin check.
  WEB_ORIGIN: prodRequired(z.string().min(1), "WEB_ORIGIN"),

  // Uploads. Production stores images in Cloudinary; without these the upload
  // routes would fail at request time, so the boot should fail instead.
  CLOUDINARY_CLOUD_NAME: prodRequired(z.string().min(1), "CLOUDINARY_CLOUD_NAME"),
  CLOUDINARY_API_KEY: prodRequired(z.string().min(1), "CLOUDINARY_API_KEY"),
  CLOUDINARY_API_SECRET: prodRequired(z.string().min(1), "CLOUDINARY_API_SECRET"),

  // Opt-in demo fixtures. Never set this in production.
  SEED_DEMO_DATA: z.enum(["true", "false"]).default("false"),

  // Reserved for the SSLCommerz integration. Optional until that lands, but
  // declared here so the contract is in one place.
  SSLCOMMERZ_STORE_ID: z.string().optional(),
  SSLCOMMERZ_STORE_PASSWORD: z.string().optional(),
  SSLCOMMERZ_SANDBOX: z.enum(["true", "false"]).default("true"),
});

// An env var set to the empty string means "not configured", not "configured
// as empty" — hosting dashboards and CI both produce these. Dropping them lets
// the optional() branches above behave the same way they do for a missing key.
const presentEnv = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== undefined && value !== ""),
);

const parsed = schema.safeParse(presentEnv);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
  // Thrown, not logged: a half-configured API must not accept traffic.
  throw new Error(`Invalid environment configuration:\n${details}`);
}

export const env = parsed.data;

/** Origins allowed to call the API from a browser. */
export const webOrigins: string[] = (env.WEB_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);
