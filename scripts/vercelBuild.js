// Vercel runs this for every deployment (see vercel.json). You don't need it locally.
import { execSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";

// Stop here with a clear message rather than publishing a blog that can't work.
for (const name of ["DATABASE_URL", "APP_SECRET"]) {
  if (!process.env[name]) {
    console.error(`${name} is missing. Add it in Vercel under Settings > Environment Variables. See docs/VERCEL.md`);
    process.exit(1);
  }
}

execSync("npm run build", { stdio: "inherit" });

// Vercel serves the files in "public" itself and sends everything else to api/index.js.
// index.html stays behind, because lib/page.js fills in each post's title and image first.
const dist = path.resolve("client/dist");
rmSync("public", { recursive: true, force: true });
cpSync(dist, "public", { recursive: true, filter: (file) => file !== path.join(dist, "index.html") });

// server.js does this at startup, but on Vercel server.js never runs.
const { createTable } = await import("../data/createTable.js");
const { migrate } = await import("../data/migrate.js");
const { pool } = await import("../db.js");
await createTable();
await migrate();
await pool.end();
