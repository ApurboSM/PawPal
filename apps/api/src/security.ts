import type { Express, NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env, webOrigins } from "./env";

const isProd = env.NODE_ENV === "production";
const isTest = env.NODE_ENV === "test";

/**
 * Paths that legitimately receive server-to-server POSTs and therefore cannot
 * carry a browser Origin header. They must authenticate themselves another way
 * (SSLCommerz callbacks are verified by HMAC / the validator API, never by the
 * session cookie, which does not exist on the API origin anyway).
 */
const ORIGINLESS_CALLBACK_PATHS = new Set<string>([
  // Reserved for the SSLCommerz integration:
  // "/api/payments/sslcommerz/ipn",
]);

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF protection by strict Origin checking.
 *
 * The session cookie is already `sameSite: "lax"`, which stops cross-site form
 * posts from carrying it. This closes the remaining gap and is what actually
 * enforces the rule, rather than relying on a cookie attribute alone.
 *
 * Origin checking is used here in preference to a synchronizer token because the
 * app posts multipart uploads from three places that do not go through the shared
 * request helper; a token would have to be threaded through each of them, and a
 * missed one fails closed in production only. Browsers always attach Origin to
 * cross-origin state-changing requests, so the check cannot be bypassed from a
 * page on another site.
 */
function originCheck(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (ORIGINLESS_CALLBACK_PATHS.has(req.path)) return next();

  const origin = req.get("origin");

  if (!origin) {
    // A same-origin fetch/XHR always sends Origin on a state-changing request.
    // Its absence means a non-browser client; allow that only outside production,
    // where curl and the test suite need it.
    if (!isProd) return next();
    return res.status(403).json({ message: "Missing origin" });
  }

  if (webOrigins.length === 0 && !isProd) return next();

  if (!webOrigins.includes(origin.replace(/\/$/, ""))) {
    return res.status(403).json({ message: "Cross-origin request rejected" });
  }

  return next();
}

/**
 * Rate limiters.
 *
 * These are only meaningful because express/proxy-addr is patched for
 * GHSA-jqcg-44mw-7w3h and `trust proxy` is set to Render's single hop — with a
 * spoofable client IP, every limit below is decorative.
 */
const limiterDefaults = {
  standardHeaders: "draft-7" as const,
  legacyHeaders: false,
  // Disabled under test so the suite can exercise handlers without tripping limits,
  // except in the tests that assert the limits themselves.
  skip: () => isTest && process.env.RATE_LIMIT_IN_TEST !== "true",
};

/** Login and registration: each attempt costs one scrypt hash (~32MB, ~100ms). */
export const authLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 15 * 60_000,
  limit: 10,
  // Count failures, not successful logins: a user legitimately signing in
  // repeatedly should not lock themselves out.
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});

/** Unauthenticated public writes that insert a row each time. */
export const publicWriteLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60 * 60_000,
  limit: 10,
  message: { message: "Too many submissions. Please try again later." },
});

/** Uploads: 5MB each, and storage costs money. */
export const uploadLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60 * 60_000,
  limit: 30,
  message: { message: "Too many uploads. Please try again later." },
});

/** Payment submissions, keyed per account rather than per IP. */
export const paymentLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60 * 60_000,
  limit: 20,
  // Keyed per account where we have one, so a shared NAT or campus IP does not
  // lock out everybody once one person submits a few payments.
  keyGenerator: (req: Request) =>
    req.user ? `user:${(req.user as { id: number }).id}` : `ip:${req.ip ?? "unknown"}`,
  message: { message: "Too many payment submissions. Please try again later." },
});

/** Backstop for everything else under /api. */
export const generalApiLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60_000,
  limit: 300,
  message: { message: "Too many requests. Please slow down." },
});

/**
 * Installs transport-level protections. Call before any route is registered.
 */
export function applySecurity(app: Express) {
  // Render terminates TLS one hop in front of the app. An exact hop count matters:
  // `true` would trust any X-Forwarded-For a client sends, which hands an attacker
  // a free way to rotate their apparent IP past every rate limit above.
  app.set("trust proxy", 1);

  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          // The API serves JSON and (currently) uploaded files. It renders no HTML
          // of its own, so this is deliberately close to a deny-all.
          scriptSrc: ["'none'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
          upgradeInsecureRequests: isProd ? [] : null,
        },
      },
      // Images are fetched cross-origin by the web app on its own domain.
      crossOriginResourcePolicy: { policy: "cross-origin" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      hsts: isProd
        ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
        : false,
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Same-origin and non-browser requests arrive without an Origin header.
        if (!origin) return callback(null, true);
        if (webOrigins.includes(origin.replace(/\/$/, ""))) return callback(null, true);
        if (!isProd && /^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
        return callback(null, false);
      },
      // Required for the session cookie when the browser talks to the API host
      // directly rather than through the Vercel rewrite.
      credentials: true,
      methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      maxAge: 600,
    }),
  );

  app.use("/api", originCheck);
  app.use("/api", generalApiLimiter);
}
