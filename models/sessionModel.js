import { createHash, randomBytes } from "node:crypto";
import { pool } from "../db.js";
import { config } from "../config.js";

const hash = (token) => createHash("sha256").update(token).digest("hex");

export const createSession = async (userId) => {
  const token = randomBytes(32).toString("hex");
  await pool.query("DELETE FROM sessions WHERE expires_at < NOW()");
  await pool.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, NOW() + make_interval(days => $3))",
    [hash(token), userId, config.sessionDays],
  );
  return token;
};

export const findSessionUser = async (token) => {
  const { rows } = await pool.query(
    `SELECT u.user_id, u.username, u.email, u.user_role
     FROM sessions s JOIN users u USING (user_id)
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [hash(token)],
  );
  return rows[0];
};

export const deleteSession = (token) =>
  pool.query("DELETE FROM sessions WHERE token_hash = $1", [hash(token)]);
