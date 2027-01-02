import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { config } from "./config.js";

export const pool = new Pool(config.db);

// Vercel pauses the server between requests. This closes unused connections before it does.
if (config.onVercel) attachDatabasePool(pool);

// An idle connection can drop (for example when the database restarts).
// Without this listener that would crash the whole server.
pool.on("error", (err) => {
  console.error("Lost an idle database connection:", err.message);
});

// Runs several queries as one unit: either all of them are saved or none.
export const withTransaction = async (work) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
