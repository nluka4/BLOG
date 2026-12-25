import { Pool } from "pg";
//
const dbpool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5434,
  user: "user123",
  password: "password123",
  database: "db123",
});

dbpool.on("connect", () => {
  console.log("Connection pool established with Dtabase");
});
export const pool = dbpool;
