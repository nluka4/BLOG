import { Pool } from "pg";

const dbpool = new Pool({
  host: "db",
  port: 5432,
  user: "user123",
  password: "password123",
  database: "db123",
});

export const pool = dbpool;
