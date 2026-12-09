import "../env";
import { count, eq } from "drizzle-orm";
import { users } from "@pawpal/shared/schema";
import { db as rawDb, hasDatabaseUrl } from "../db";
import { hashPassword } from "../password";

/**
 * Creates the first admin account.
 *
 * This replaces the old behaviour where DatabaseStorage invented an
 * `admin` / `admin` account on any boot that found an empty users table — which
 * meant a fresh production deploy shipped with publicly known credentials for the
 * one role that can approve payments.
 *
 * Run once per environment:
 *   ADMIN_USERNAME=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm --prefix apps/api run create-admin
 */
async function main() {
  if (!hasDatabaseUrl || !rawDb) {
    throw new Error("DATABASE_URL must be set to create an admin.");
  }
  const db = rawDb;

  const username = process.env.ADMIN_USERNAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrator";

  const missing = [
    !username && "ADMIN_USERNAME",
    !email && "ADMIN_EMAIL",
    !password && "ADMIN_PASSWORD",
  ].filter(Boolean);
  if (missing.length) {
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
  }

  // Same policy the registration endpoint enforces, plus a longer floor: this
  // account approves payments, so it should not be weaker than a normal login.
  if (password!.length < 12 || !/[A-Za-z]/.test(password!) || !/[0-9]/.test(password!)) {
    throw new Error(
      "ADMIN_PASSWORD must be at least 12 characters and contain a letter and a digit.",
    );
  }

  const [{ count: adminCount }] = await db
    .select({ count: count() })
    .from(users)
    .where(eq(users.role, "admin"));

  if (adminCount > 0) {
    throw new Error(
      `Refusing to run: ${adminCount} admin account(s) already exist. ` +
        "Promote or reset an existing account instead.",
    );
  }

  const [existing] = await db.select().from(users).where(eq(users.username, username!));
  if (existing) {
    throw new Error(`A user named "${username}" already exists.`);
  }

  const [created] = await db
    .insert(users)
    .values({
      username: username!,
      email: email!,
      name,
      password: await hashPassword(password!),
      role: "admin",
    })
    .returning({ id: users.id, username: users.username });

  // Deliberately does not echo the password.
  console.log(`Created admin #${created.id} (${created.username}).`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
