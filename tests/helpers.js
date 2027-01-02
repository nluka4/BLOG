import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import pg from "pg";

// Starts the real app against its own temporary database, so the tests
// never touch your blog's data and the test files can run side by side.
export const startBlog = async (name) => {
  // Never let the tests reach a hosted database or image store, even if .env names one.
  for (const key of ["DATABASE_URL", "BLOB_STORE_ID", "BLOB_READ_WRITE_TOKEN"]) process.env[key] = "";

  const database = `blog_test_${name}`;
  const { config } = await import("../config.js");

  const maintenance = new pg.Client(config.db);
  await maintenance.connect();
  await maintenance.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
  await maintenance.query(`CREATE DATABASE ${database}`);

  config.db.database = database;
  config.uploadsDir = await mkdtemp(path.join(tmpdir(), "blog-uploads-"));

  const { pool } = await import("../db.js");
  const { createTable } = await import("../data/createTable.js");
  const { migrate } = await import("../data/migrate.js");
  const { hashPassword } = await import("../lib/password.js");
  const { saveAdmin } = await import("../models/userModel.js");
  const { app } = await import("../app.js");

  await createTable();
  await migrate();
  await saveAdmin("Tester", "admin@example.test", await hashPassword("test-password-1"));

  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const origin = `http://localhost:${server.address().port}`;

  // A small browser stand-in that remembers cookies.
  const visitor = (userAgent = "Mozilla/5.0 Test") => {
    const cookies = new Map();
    return async (method, url, body) => {
      const form = body instanceof FormData;
      const response = await fetch(origin + url, {
        method,
        headers: {
          "user-agent": userAgent,
          cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; "),
          ...(body && !form && { "content-type": "application/json" }),
        },
        body: form ? body : body && JSON.stringify(body),
      });
      for (const cookie of response.headers.getSetCookie()) {
        const [key, value] = cookie.split(";")[0].split("=");
        cookies.set(key, value);
      }
      const text = await response.text();
      const isJson = response.headers.get("content-type")?.includes("json");
      return { status: response.status, headers: response.headers, text, ...(isJson && text && JSON.parse(text)) };
    };
  };

  return {
    pool,
    visitor,
    admin: async () => {
      const request = visitor();
      await request("POST", "/api/auth/login", { email: "admin@example.test", password: "test-password-1" });
      return request;
    },
    stop: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await pool.end();
      await maintenance.query(`DROP DATABASE ${database} WITH (FORCE)`);
      await maintenance.end();
      await rm(config.uploadsDir, { recursive: true, force: true });
    },
  };
};

export const textBlock = (html, span = 12) => ({ id: `b${Math.random()}`, type: "text", span, data: { html } });
export const row = (...blocks) => ({ id: `r${Math.random()}`, blocks });
export const draft = (changes = {}) => ({ title: "A post", content: { rows: [row(textBlock("<p>Hello</p>"))] }, ...changes });
