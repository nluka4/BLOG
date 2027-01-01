import { readdir, readFile } from "node:fs/promises";
import { withTransaction } from "../db.js";

const folder = new URL("./migrations/", import.meta.url);

// CREATE TABLE IF NOT EXISTS can't change a table that already exists.
// Migrations can: each .sql file runs exactly once, in order of its number,
// and schema_migrations remembers which ones already ran.
// To change the schema later, add 002_something.sql. Never edit an old file.
export const migrate = () =>
  withTransaction(async (client) => {
    // If two servers start at once, the second waits here for the first.
    await client.query("SELECT pg_advisory_xact_lock(4217)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    const { rows } = await client.query("SELECT name FROM schema_migrations");
    const done = new Set(rows.map((row) => row.name));

    const files = (await readdir(folder)).filter((f) => f.endsWith(".sql")).sort();
    for (const file of files) {
      if (done.has(file)) continue;
      await client.query(await readFile(new URL(file, folder), "utf8"));
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      console.log(`Migration applied: ${file}`);
    }
  });
