import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { storage } from "./storage";
import { hashPassword, comparePasswords } from "./password";
import { User as SelectUser } from "@pawpal/shared/schema";
import { z } from "zod";
import { createHmac, timingSafeEqual } from "crypto";

// Mirrors the client-side registration form. `role` is intentionally absent so it
// can never be supplied by the caller.
const registerBodySchema = z.object({
  username: z.string().trim().min(3, "Username must be at least 3 characters").max(40),
  email: z.string().trim().email("Valid email is required"),
  name: z.string().trim().min(2, "Name is required").max(100),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200)
    .regex(/[a-zA-Z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

// The fallback is public (it's in this repo), so anyone could sign a session
// cookie or chat ticket for any user with it. Fine on a laptop, never in production.
if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set in production");
}
const sessionSecret = process.env.SESSION_SECRET || "pawpal-session-secret";

const CHAT_TICKET_TTL_MS = 60_000; // only has to outlive opening the socket

const signChat = (payload: string) =>
  createHmac("sha256", sessionSecret).update(`chat:${payload}`).digest("base64url");

/**
 * The chat socket lives on the API host while the site is served from Netlify,
 * so the session cookie never reaches it. The page fetches this ticket through
 * the cookie-authenticated API and hands it to the socket instead.
 */
export function issueChatTicket(userId: number): string {
  const payload = `${userId}.${Date.now() + CHAT_TICKET_TTL_MS}`;
  return `${payload}.${signChat(payload)}`;
}

/** The user id a ticket was issued for, or null if it is forged, malformed or expired. */
export function verifyChatTicket(ticket: string | null | undefined): number | null {
  const [userId, expires, signature] = (ticket ?? "").split(".");
  if (!userId || !expires || !signature) return null;
  const expected = Buffer.from(signChat(`${userId}.${expires}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (Number(expires) < Date.now()) return null;
  const id = Number(userId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    }
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false);
        }
        return done(null, user);
      } catch (error) {
        return done(error as Error);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    // Without the catch a DB outage leaves `done` uncalled and every request with
    // a session cookie hangs instead of reaching the error handler.
    try {
      done(null, await storage.getUser(id));
    } catch (error) {
      done(error);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      const parsed = registerBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: "Invalid registration details",
          errors: parsed.error.issues,
        });
      }

      const { username, email, name, password: plainPassword } = parsed.data;

      // Check if username or email already exists
      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email already exists" });
      }

      // `role` is deliberately never taken from the request body — otherwise any
      // visitor could self-register as an admin.
      const user = await storage.createUser({
        username,
        email,
        name,
        role: "user",
        password: await hashPassword(plainPassword),
      });

      // Remove password from response
      const { password, ...userWithoutPassword } = user;

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(userWithoutPassword);
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, _info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: "Invalid username or password" });
      
      req.login(user, (err) => {
        if (err) return next(err);
        
        // Remove password from response
        const { password, ...userWithoutPassword } = user;
        res.status(200).json(userWithoutPassword);
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/chat/ticket", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.set("Cache-Control", "no-store");
    res.json({ ticket: issueChatTicket(req.user.id) });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Remove password from response
    const { password, ...userWithoutPassword } = req.user;
    res.json(userWithoutPassword);
  });
}
