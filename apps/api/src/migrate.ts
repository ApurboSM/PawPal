import "./env";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./db";

/**
 * Applies numbered SQL migrations from apps/api/migrations, once each, in order.
 *
 * This replaces two things that should never have been used on a production
 * database:
 *
 *  - `drizzle-kit push`, which diffs the live schema against the TypeScript one
 *    and resolves the difference destructively. A renamed column reads as
 *    drop-then-add, and anything in the database but not in the schema file —
 *    including the session table connect-pg-simple creates at runtime — is a
 *    candidate for removal. There is no review step and no rollback.
 *  - an imperative src/migrate.ts that no npm script referenced, had no record
 *    of what had already run, and was the sole creator of the payments table.
 *
 * Each file runs inside its own transaction, so a failure leaves the database
 * on the last complete migration rather than half-way through one.
 */

const migrationsDir = path.resolve(fileURLToPath(new URL("../migrations", import.meta.url)));

async function migrate() {
  if (!pool) {
    throw new Error("DATABASE_URL must be set to run migrations");
  }

  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const applied = new Set(
      (await client.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map(
        (row) => row.name,
      ),
    );

    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    if (files.length === 0) {
      console.log("No migration files found.");
      return;
    }

    let ran = 0;
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`- ${file} (already applied)`);
        continue;
      }

      const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      process.stdout.write(`- ${file} ... `);

      try {
        await client.query("BEGIN");
        await client.query(sqlText);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log("applied");
        ran += 1;
      } catch (error) {
        await client.query("ROLLBACK");
        console.log("FAILED");
        throw error;
      }
    }

    console.log(ran === 0 ? "Database already up to date." : `Applied ${ran} migration(s).`);
  } finally {
    client.release();
  }
}

migrate()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Migration failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
