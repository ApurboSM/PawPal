import express, { type Request, Response, NextFunction } from "express";
import compression from "compression";
import type { Server } from "http";
import { registerRoutes } from "./routes";
import { applySecurity } from "./security";
import { log } from "./logger";

/**
 * Builds the fully wired app without binding a port.
 *
 * Split out of index.ts so the test suite exercises the real middleware stack —
 * security headers, the CSRF origin check, rate limiters, routes and the error
 * handler — rather than a hand-assembled approximation that could drift from
 * what actually runs in production.
 */

/** Network-level DB failures (Neon asleep/archived, DNS, timeout), as opposed to a bad query. */
const DB_DOWN_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "57P01",
  "57P03",
]);

function isDatabaseUnavailable(err: any): boolean {
  // The Neon driver rejects with the WebSocket's ErrorEvent itself; the socket error is on `.error`.
  if (err?.constructor?.name === "ErrorEvent") return true;
  if (DB_DOWN_CODES.has(err?.code) || DB_DOWN_CODES.has(err?.error?.code)) return true;
  return /connection terminated|timeout exceeded when trying to connect/i.test(String(err?.message));
}

function summarizeForLog(body: unknown) {
  if (body == null) return body;
  if (Array.isArray(body)) return { type: "array", length: body.length };
  if (typeof body === "object") {
    const obj = body as Record<string, unknown>;
    const keys = Object.keys(obj);
    return {
      type: "object",
      keys: keys.slice(0, 10),
      ...(typeof obj.message === "string" ? { message: obj.message } : {}),
    };
  }
  return body;
}

export async function createApp(): Promise<{ app: express.Express; server: Server }> {
  const app = express();

  // Security headers, CORS, trust-proxy and the CSRF origin check must be in
  // place before any route or body parser runs.
  applySecurity(app);

  app.use(compression());
  // Explicit, rather than relying on the 100kb default staying the default.
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" }));

  // Uploads are served by Cloudinary, not from this process. The old
  // express.static("/uploads") mount was the sink half of a stored-XSS chain:
  // the upload routes let a client choose the file extension, and this served
  // the result as HTML on an origin the site proxies, cached for 30 days.
  //
  // Rows written before the move still hold /uploads/... paths. They 404 rather
  // than resolving to anything executable, which is the safe failure.

  if (process.env.NODE_ENV !== "test") {
    app.use((req, res, next) => {
      const start = Date.now();
      const path = req.path;
      let capturedJsonResponse: Record<string, any> | undefined = undefined;

      const originalResJson = res.json;
      res.json = function (bodyJson, ...args) {
        capturedJsonResponse = bodyJson;
        return originalResJson.apply(res, [bodyJson, ...args]);
      };

      res.on("finish", () => {
        const duration = Date.now() - start;
        if (path.startsWith("/api")) {
          let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
          if (capturedJsonResponse) {
            // Avoid expensive JSON.stringify on large payloads (e.g. pets lists).
            logLine += ` :: ${JSON.stringify(summarizeForLog(capturedJsonResponse))}`;
          }

          if (logLine.length > 80) {
            logLine = logLine.slice(0, 79) + "…";
          }

          log(logLine);
        }
      });

      next();
    });
  }

  const server = await registerRoutes(app);

  // Unknown API routes answer in JSON like every other API response, instead of
  // Express's HTML "Cannot POST" page, which clients would otherwise show raw.
  app.use("/api", (_req, res) => {
    res.status(404).json({ message: "Not found" });
  });

  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);

    const status = err.status || err.statusCode || 500;
    if (status < 500) {
      return res.status(status).json({ message: err.message || "Request failed" });
    }

    // 5xx details (SQL, hostnames, stack) stay in the log, never in the response.
    console.error(`${req.method} ${req.path} failed:`, err);
    if (isDatabaseUnavailable(err)) {
      return res.status(503).json({
        message: "PawPal is having trouble reaching its database. Please try again in a moment.",
      });
    }
    res.status(status).json({ message: "Something went wrong on our side. Please try again." });
  });

  return { app, server };
}
