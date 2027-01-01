import "dotenv/config";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Every setting the server needs is read here, once.
// "dotenv/config" is imported first, so .env is loaded before anything reads it.
const root = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 5434,
    user: process.env.DB_USER || "user123",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "db123",
  },
  // Mixed into visitor hashes. Without it in .env, a random one is used until restart.
  secret: process.env.APP_SECRET || randomBytes(32).toString("hex"),
  // How many proxies (nginx, Cloudflare...) sit in front of the app. 0 = none.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  uploadsDir: process.env.UPLOADS_DIR || path.join(root, "uploads"),
  clientDir: path.join(root, "client", "dist"),
  sessionDays: 14,
};
