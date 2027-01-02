import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Every setting the server needs is read here, once.
// "dotenv/config" is imported first, so .env is loaded before anything reads it.
const root = path.dirname(fileURLToPath(import.meta.url));

const onVercel = Boolean(process.env.VERCEL); // Vercel sets this itself

export const config = {
  onVercel,
  port: Number(process.env.PORT) || 3000,
  // A hosted database gives one address with everything in it. Without it: the Docker database.
  db: process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } : {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 5434,
    user: process.env.DB_USER || "user123",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "db123",
  },
  // Mixed into visitor hashes. Without APP_SECRET it is made from the hosted database's address,
  // which is just as private and never changes between restarts. Without either it is random.
  secret:
    process.env.APP_SECRET ||
    createHash("sha256").update(process.env.DATABASE_URL || randomBytes(32)).digest("hex"),
  // How many proxies (nginx, Cloudflare...) sit in front of the app. 0 = none.
  trustProxy: Number(process.env.TRUST_PROXY) || (onVercel ? 1 : 0),
  uploadsDir: process.env.UPLOADS_DIR || path.join(root, "uploads"),
  // Vercel sets one of these when a Blob store is connected to the project.
  useBlob: Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN),
  clientDir: path.join(root, "client", "dist"),
  sessionDays: 14,
};
